import 'server-only';
import { request } from 'node:https';
import { rootCertificates } from 'node:tls';
import { certificate } from './digicert-intermediate.json';
import { cacheLife } from 'next/cache';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { rateSchema } from '../models/schemas';

// Only the public observation date enters this cache.
export async function fetchOfficialRate(date: string) {
  'use cache';
  cacheLife('days');
  const [year, month, day] = date.split('-').map(Number);
  // BCN serves an incomplete chain. Supply its intermediate only for this host.
  const xml = await new Promise<string>((resolve, reject) => {
    const req = request(
      'https://servicios.bcn.gob.ni/Tc_Servicio/ServicioTC.asmx',
      {
        method: 'POST',
        ca: [...rootCertificates, certificate],
        signal: AbortSignal.timeout(9000),
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: 'http://servicios.bcn.gob.ni/RecuperaTC_Dia',
        },
      },
      async (res) => {
        try {
          if (res.statusCode !== 200) throw Error('BCN unavailable');
          res.setEncoding('utf8');
          let body = '';
          for await (const chunk of res) {
            body += chunk;
            if (body.length > 16384) throw Error('Oversized BCN response');
          }
          resolve(body);
        } catch (error) {
          reject(error);
        }
      },
    );
    req.on('error', reject);
    req.end(
      `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><RecuperaTC_Dia xmlns="http://servicios.bcn.gob.ni/"><Ano>${year}</Ano><Mes>${month}</Mes><Dia>${day}</Dia></RecuperaTC_Dia></soap:Body></soap:Envelope>`,
    );
  });

  const value = rateSchema.parse(
    /<RecuperaTC_DiaResult>\s*([0-9.]+)\s*<\/RecuperaTC_DiaResult>/.exec(
      xml,
    )?.[1],
  );
  return value.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

// Optional ingestion only. Never use this writer for user data.
export async function storeOfficialRate(date: string, rate: string) {
  const key = process.env.BCN_CACHE_WRITE_KEY;
  if (!key) return;
  const result = await fetch(
    getSupabaseConfig().url + '/rest/v1/exchange_rates',
    {
      method: 'POST',
      headers: {
        apikey: key,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({ rate_date: date, rate }),
    },
  );
  if (!result.ok) throw Error('Could not cache public exchange rate');
}
