import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateProfile } from '../actions';
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  client: vi.fn(),
  from: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  single: vi.fn(),
  revalidate: vi.fn(),
  readSelect: vi.fn(),
  readEq: vi.fn(),
  current: vi.fn(),
  is: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  sign: vi.fn(),
  prepare: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getCurrentUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ createClient: mocks.client }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('../avatar-image', () => ({ prepareAvatar: mocks.prepare }));
vi.mock('node:crypto', () => ({
  randomUUID: () => '10000000-0000-0000-0000-000000000001',
}));
beforeEach(() => {
  mocks.user.mockResolvedValue({
    id: 'verified-id',
    email: 'a@example.com',
    access_token: 'secret',
  });
  mocks.client.mockResolvedValue({
    from: mocks.from,
    storage: {
      from: () => ({
        upload: mocks.upload,
        remove: mocks.remove,
        createSignedUrl: mocks.sign,
      }),
    },
  });
  mocks.from.mockReturnValue({
    update: mocks.update,
    select: mocks.readSelect,
  });
  mocks.readSelect.mockReturnValue({ eq: mocks.readEq });
  mocks.readEq.mockReturnValue({ maybeSingle: mocks.current });
  mocks.current.mockResolvedValue({ data: { avatar_path: null }, error: null });
  mocks.upload.mockResolvedValue({ error: null });
  mocks.remove.mockResolvedValue({ error: null });
  mocks.sign.mockResolvedValue({
    data: { signedUrl: 'https://local.test/signed-avatar' },
    error: null,
  });
  mocks.prepare.mockResolvedValue(Buffer.from('normalized'));
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({
    select: mocks.select,
    eq: mocks.eq,
    is: mocks.is,
  });
  mocks.is.mockReturnValue({ select: mocks.select });
  mocks.select.mockReturnValue({ maybeSingle: mocks.single });
  mocks.single.mockResolvedValue({
    data: { display_name: 'Ana' },
    error: null,
  });
});
describe('updateProfile', () => {
  it.each([null, {}, 'invalid upload'])(
    'rejects a malformed upload payload before accessing the backend: %s',
    async (upload) => {
      const result = await updateProfile(
        { displayName: 'Ana' },
        upload as FormData,
      );
      expect(result).toEqual({
        status: 'error',
        message: 'Revisa la foto de perfil.',
      });
      expect(mocks.user).not.toHaveBeenCalled();
      expect(mocks.client).not.toHaveBeenCalled();
    },
  );
  it('updates only the verified user name and refreshes the private UI', async () => {
    expect(
      await updateProfile({
        displayName: ' Ana ',
        id: 'other-user',
        email: 'other@example.com',
        password: 'secret',
        default_currency: 'USD',
      }),
    ).toEqual({
      status: 'success',
      profile: {
        displayName: 'Ana',
        avatarPath: null,
        avatarUrl: null,
        emailInitial: 'A',
      },
    });
    expect(mocks.from).toHaveBeenCalledWith('profiles');
    expect(mocks.update).toHaveBeenCalledWith({ display_name: 'Ana' });
    expect(mocks.eq).toHaveBeenCalledWith('id', 'verified-id');
    expect(mocks.select).toHaveBeenCalledWith('display_name, avatar_path');
    expect(mocks.revalidate).toHaveBeenCalledWith('/', 'layout');
  });
  it('persists an empty optional name as null', async () => {
    mocks.single.mockResolvedValue({
      data: { display_name: null },
      error: null,
    });
    expect(await updateProfile({ displayName: '   ' })).toEqual({
      status: 'success',
      profile: {
        displayName: '',
        avatarPath: null,
        avatarUrl: null,
        emailInitial: 'A',
      },
    });
    expect(mocks.update).toHaveBeenCalledWith({ display_name: null });
  });
  it.each([undefined, ''])(
    'uses a safe initial when the verified identity has no email: %s',
    async (email) => {
      mocks.user.mockResolvedValue({ id: 'verified-id', email });
      const result = await updateProfile({ displayName: 'Ana' });
      expect(result).toMatchObject({
        status: 'success',
        profile: { emailInitial: '?' },
      });
      expect(mocks.eq).toHaveBeenCalledWith('id', 'verified-id');
      expect(JSON.stringify(result)).not.toContain('access_token');
    },
  );
  it('rejects invalid input before calling the backend', async () => {
    const result = await updateProfile({ displayName: 'x'.repeat(81) });
    expect(result).toMatchObject({
      status: 'error',
      fieldErrors: {
        displayName: ['El nombre debe tener como máximo 80 caracteres'],
      },
    });
    expect(mocks.user).not.toHaveBeenCalled();
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it('rejects an absent or expired session', async () => {
    mocks.user.mockResolvedValue(null);
    expect((await updateProfile({ displayName: 'Ana' })).status).toBe(
      'unauthenticated',
    );
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it.each([
    { data: null, error: { message: 'private database error' } },
    { data: null, error: null },
  ])(
    'handles provider errors and zero affected rows safely',
    async (response) => {
      mocks.single.mockResolvedValue(response);
      expect(await updateProfile({ displayName: 'Ana' })).toEqual({
        status: 'error',
        message: 'No se pudo guardar tu perfil. Inténtalo de nuevo.',
      });
      expect(mocks.revalidate).not.toHaveBeenCalled();
    },
  );
  it('handles transport and authentication service failures safely', async () => {
    mocks.user.mockRejectedValue(new Error('secret'));
    expect(await updateProfile({ displayName: 'Ana' })).toEqual({
      status: 'error',
      message:
        'No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.',
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

// Storage is mocked only at the SDK boundary; validation and coordination remain real.
describe('updateProfile avatar lifecycle', () => {
  const newPath = 'verified-id/10000000-0000-0000-0000-000000000001.webp';
  const oldPath = 'verified-id/20000000-0000-0000-0000-000000000002.webp';
  function payload(
    file: File = new File(['png'], 'photo.png', { type: 'image/png' }),
  ) {
    const data = new FormData();
    data.set('avatar', file);
    return data;
  }
  it('uploads a normalized image to the verified folder and stores only its path', async () => {
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: newPath },
      error: null,
    });
    const result = await updateProfile(
      { displayName: 'Ana', avatar_path: 'other/path' },
      payload(),
    );
    expect(result).toMatchObject({
      status: 'success',
      profile: {
        avatarPath: newPath,
        avatarUrl: 'https://local.test/signed-avatar',
      },
    });
    expect(mocks.upload).toHaveBeenCalledWith(
      newPath,
      Buffer.from('normalized'),
      { contentType: 'image/webp', upsert: false, cacheControl: '60' },
    );
    expect(mocks.update).toHaveBeenCalledWith({
      display_name: 'Ana',
      avatar_path: newPath,
    });
    expect(mocks.is).toHaveBeenCalledWith('avatar_path', null);
  });
  it('replaces an avatar and deletes the old object only after the row is saved', async () => {
    mocks.current.mockResolvedValue({
      data: { avatar_path: oldPath },
      error: null,
    });
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: newPath },
      error: null,
    });
    await updateProfile({ displayName: 'Ana' }, payload());
    expect(mocks.eq).toHaveBeenCalledWith('avatar_path', oldPath);
    expect(mocks.remove).toHaveBeenCalledWith([oldPath]);
    expect(mocks.single.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.remove.mock.invocationCallOrder[0],
    );
  });
  it('removes the reference before deleting the old avatar', async () => {
    mocks.current.mockResolvedValue({
      data: { avatar_path: oldPath },
      error: null,
    });
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: null },
      error: null,
    });
    expect(
      (await updateProfile({ displayName: 'Ana', removeAvatar: true })).status,
    ).toBe('success');
    expect(mocks.update).toHaveBeenCalledWith({
      display_name: 'Ana',
      avatar_path: null,
    });
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.remove).toHaveBeenCalledWith([oldPath]);
  });
  it('rejects conflicting upload and removal intentions', async () => {
    expect(
      (
        await updateProfile(
          { displayName: 'Ana', removeAvatar: true },
          payload(),
        )
      ).status,
    ).toBe('error');
    expect(mocks.user).not.toHaveBeenCalled();
  });
  it.each([
    new File(['svg'], 'image.svg', { type: 'image/svg+xml' }),
    new File([], 'empty.png', { type: 'image/png' }),
    new File([new Uint8Array(2097153)], 'large.png', { type: 'image/png' }),
  ])('rejects unsafe file metadata before touching Storage', async (file) => {
    const result = await updateProfile({ displayName: 'Ana' }, payload(file));
    expect(result).toMatchObject({
      status: 'error',
      fieldErrors: { avatarFile: expect.any(Array) },
    });
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('rejects non-file form parts', async () => {
    const data = new FormData();
    data.set('avatar', 'fake');
    expect((await updateProfile({ displayName: 'Ana' }, data)).status).toBe(
      'error',
    );
  });
  it('handles a missing row before uploading', async () => {
    mocks.current.mockResolvedValue({ data: null, error: null });
    expect(
      (await updateProfile({ displayName: 'Ana' }, payload())).status,
    ).toBe('error');
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('handles a failed initial read', async () => {
    mocks.current.mockResolvedValue({ data: null, error: {} });
    expect(
      (await updateProfile({ displayName: 'Ana' }, payload())).status,
    ).toBe('error');
  });
  it('rejects corrupt image bytes without uploading', async () => {
    mocks.prepare.mockRejectedValue(new Error('corrupt'));
    expect(
      await updateProfile({ displayName: 'Ana' }, payload()),
    ).toMatchObject({
      status: 'error',
      fieldErrors: { avatarFile: expect.any(Array) },
    });
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('does not mutate the profile after a failed upload', async () => {
    mocks.upload.mockResolvedValue({ error: {} });
    expect(
      (await updateProfile({ displayName: 'Ana' }, payload())).status,
    ).toBe('error');
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('compensates an uploaded object after a failed database write', async () => {
    mocks.single.mockResolvedValue({ data: null, error: {} });
    await updateProfile({ displayName: 'Ana' }, payload());
    expect(mocks.remove).toHaveBeenCalledWith([newPath]);
  });
  it('compensates a concurrent update that matches no row', async () => {
    mocks.single.mockResolvedValue({ data: null, error: null });
    await updateProfile({ displayName: 'Ana' }, payload());
    expect(mocks.remove).toHaveBeenCalledWith([newPath]);
  });
  it('compensates on unexpected write failures', async () => {
    mocks.single.mockRejectedValue(new Error('offline'));
    await updateProfile({ displayName: 'Ana' }, payload());
    expect(mocks.remove).toHaveBeenCalledWith([newPath]);
  });
  it.each(['provider', 'transport'])(
    'warns when old object cleanup fails: %s',
    async (kind) => {
      mocks.current.mockResolvedValue({
        data: { avatar_path: oldPath },
        error: null,
      });
      mocks.single.mockResolvedValue({
        data: { display_name: 'Ana', avatar_path: null },
        error: null,
      });
      if (kind === 'provider') mocks.remove.mockResolvedValue({ error: {} });
      else mocks.remove.mockRejectedValue(new Error('offline'));
      expect(
        await updateProfile({ displayName: 'Ana', removeAvatar: true }),
      ).toMatchObject({
        status: 'success',
        warning: 'Perfil guardado. No pudimos eliminar la foto anterior.',
      });
    },
  );
  it('warns without undoing a saved avatar when URL signing fails', async () => {
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: newPath },
      error: null,
    });
    mocks.sign.mockResolvedValue({ data: null, error: {} });
    expect(
      await updateProfile({ displayName: 'Ana' }, payload()),
    ).toMatchObject({
      status: 'success',
      warning: expect.stringContaining('No pudimos mostrar'),
      profile: { avatarPath: newPath, avatarUrl: null },
    });
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('does not remove a committed avatar if revalidation fails', async () => {
    mocks.single.mockResolvedValue({
      data: { display_name: 'Ana', avatar_path: newPath },
      error: null,
    });
    mocks.revalidate.mockImplementationOnce(() => {
      throw new Error('revalidation failed');
    });
    expect(
      (await updateProfile({ displayName: 'Ana' }, payload())).status,
    ).toBe('error');
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
