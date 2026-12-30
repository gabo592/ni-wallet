export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      accounts: {
        Row: {
          archived: boolean;
          color: Database['public']['Enums']['account_color'];
          created_at: string;
          currency: Database['public']['Enums']['account_currency'];
          icon: Database['public']['Enums']['account_icon'];
          id: string;
          kind: Database['public']['Enums']['account_kind'];
          name: string;
          opening_cents: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          color: Database['public']['Enums']['account_color'];
          created_at?: string;
          currency: Database['public']['Enums']['account_currency'];
          icon: Database['public']['Enums']['account_icon'];
          id: string;
          kind: Database['public']['Enums']['account_kind'];
          name: string;
          opening_cents: number;
          user_id?: string;
        };
        Update: {
          archived?: boolean;
          color?: Database['public']['Enums']['account_color'];
          created_at?: string;
          currency?: Database['public']['Enums']['account_currency'];
          icon?: Database['public']['Enums']['account_icon'];
          id?: string;
          kind?: Database['public']['Enums']['account_kind'];
          name?: string;
          opening_cents?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      card_operations: {
        Row: {
          card_id: string | null;
          category_id: string | null;
          created_at: string;
          description: string;
          destination: string | null;
          id: string;
          kind: string;
          operation_date: string;
          origin: string | null;
          original_cents: number;
          original_currency: Database['public']['Enums']['account_currency'];
          posted_cents: number;
          posted_currency: Database['public']['Enums']['account_currency'];
          rate: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          card_id?: string | null;
          category_id?: string | null;
          created_at?: string;
          description: string;
          destination?: string | null;
          id: string;
          kind: string;
          operation_date: string;
          origin?: string | null;
          original_cents: number;
          original_currency: Database['public']['Enums']['account_currency'];
          posted_cents: number;
          posted_currency: Database['public']['Enums']['account_currency'];
          rate?: never;
          user_id: string;
        };
        Update: {
          card_id?: string | null;
          category_id?: string | null;
          created_at?: string;
          description?: string;
          destination?: string | null;
          id?: string;
          kind?: string;
          operation_date?: string;
          origin?: string | null;
          original_cents?: number;
          original_currency?: Database['public']['Enums']['account_currency'];
          posted_cents?: number;
          posted_currency?: Database['public']['Enums']['account_currency'];
          rate?: never;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'card_operations_card_id_fkey';
            columns: ['card_id'];
            isOneToOne: false;
            referencedRelation: 'credit_cards';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'card_operations_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'card_operations_destination_fkey';
            columns: ['destination'];
            isOneToOne: false;
            referencedRelation: 'account_balances';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'card_operations_destination_fkey';
            columns: ['destination'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'card_operations_origin_fkey';
            columns: ['origin'];
            isOneToOne: false;
            referencedRelation: 'account_balances';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'card_operations_origin_fkey';
            columns: ['origin'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
        ];
      };
      categories: {
        Row: {
          archived: boolean;
          color: Database['public']['Enums']['category_color'];
          icon: Database['public']['Enums']['category_icon'];
          id: string;
          kind: Database['public']['Enums']['category_kind'];
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          color: Database['public']['Enums']['category_color'];
          icon: Database['public']['Enums']['category_icon'];
          id?: string;
          kind: Database['public']['Enums']['category_kind'];
          name: string;
          user_id?: string;
        };
        Update: {
          archived?: boolean;
          color?: Database['public']['Enums']['category_color'];
          icon?: Database['public']['Enums']['category_icon'];
          id?: string;
          kind?: Database['public']['Enums']['category_kind'];
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      credit_cards: {
        Row: {
          brand: Database['public']['Enums']['card_brand'];
          currency: Database['public']['Enums']['account_currency'];
          deleted_at: string | null;
          id: string;
          last_four: string | null;
          limit_cents: number;
          name: string;
          next_cutoff: string | null;
          next_payment: string | null;
          previous_nio_cents: number | null;
          previous_usd_cents: number | null;
          reported_nio_cents: number | null;
          reported_usd_cents: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          brand: Database['public']['Enums']['card_brand'];
          currency: Database['public']['Enums']['account_currency'];
          deleted_at?: string | null;
          id: string;
          last_four?: string | null;
          limit_cents: number;
          name: string;
          next_cutoff?: string | null;
          next_payment?: string | null;
          previous_nio_cents?: number | null;
          previous_usd_cents?: number | null;
          reported_nio_cents?: number | null;
          reported_usd_cents?: number | null;
          user_id?: string;
        };
        Update: {
          brand?: Database['public']['Enums']['card_brand'];
          currency?: Database['public']['Enums']['account_currency'];
          deleted_at?: string | null;
          id?: string;
          last_four?: string | null;
          limit_cents?: number;
          name?: string;
          next_cutoff?: string | null;
          next_payment?: string | null;
          previous_nio_cents?: number | null;
          previous_usd_cents?: number | null;
          reported_nio_cents?: number | null;
          reported_usd_cents?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      exchange_rates: {
        Row: {
          base_currency: Database['public']['Enums']['account_currency'];
          fetched_at: string;
          provider: string;
          quote_currency: Database['public']['Enums']['account_currency'];
          rate: number;
          rate_date: string;
          rate_text: string | null;
        };
        ComputedFields: never;
        Insert: {
          base_currency?: Database['public']['Enums']['account_currency'];
          fetched_at?: string;
          provider?: string;
          quote_currency?: Database['public']['Enums']['account_currency'];
          rate: number;
          rate_date: string;
          rate_text?: never;
        };
        Update: {
          base_currency?: Database['public']['Enums']['account_currency'];
          fetched_at?: string;
          provider?: string;
          quote_currency?: Database['public']['Enums']['account_currency'];
          rate?: number;
          rate_date?: string;
          rate_text?: never;
        };
        Relationships: [];
      };
      monthly_budgets: {
        Row: {
          category_id: string;
          currency: Database['public']['Enums']['account_currency'];
          limit_cents: number;
          month: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          currency: Database['public']['Enums']['account_currency'];
          limit_cents: number;
          month: string;
          user_id?: string;
        };
        Update: {
          category_id?: string;
          currency?: Database['public']['Enums']['account_currency'];
          limit_cents?: number;
          month?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'monthly_budgets_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          default_currency: string;
          display_name: string | null;
          id: string;
          locale: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          default_currency?: string;
          display_name?: string | null;
          id: string;
          locale?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          default_currency?: string;
          display_name?: string | null;
          id?: string;
          locale?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          account_amount_cents: number;
          account_id: string;
          category_id: string;
          created_at: string;
          deleted_at: string | null;
          description: string;
          exchange_rate: number | null;
          exchange_rate_source: string | null;
          id: string;
          kind: Database['public']['Enums']['category_kind'];
          original_amount_cents: number;
          original_currency: Database['public']['Enums']['account_currency'];
          reference_exchange_rate: number | null;
          revision: number;
          transaction_date: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_amount_cents: number;
          account_id: string;
          category_id: string;
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          exchange_rate?: number | null;
          exchange_rate_source?: string | null;
          id: string;
          kind: Database['public']['Enums']['category_kind'];
          original_amount_cents: number;
          original_currency: Database['public']['Enums']['account_currency'];
          reference_exchange_rate?: number | null;
          revision?: number;
          transaction_date: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          account_amount_cents?: number;
          account_id?: string;
          category_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          exchange_rate?: number | null;
          exchange_rate_source?: string | null;
          id?: string;
          kind?: Database['public']['Enums']['category_kind'];
          original_amount_cents?: number;
          original_currency?: Database['public']['Enums']['account_currency'];
          reference_exchange_rate?: number | null;
          revision?: number;
          transaction_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'transactions_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'account_balances';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      account_balances: {
        Row: {
          archived: boolean | null;
          balance_cents: string | null;
          color: Database['public']['Enums']['account_color'] | null;
          created_at: string | null;
          currency: Database['public']['Enums']['account_currency'] | null;
          icon: Database['public']['Enums']['account_icon'] | null;
          id: string | null;
          kind: Database['public']['Enums']['account_kind'] | null;
          name: string | null;
          opening_cents: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      wallet_entries: {
        Row: {
          account_id: string | null;
          day: string | null;
          delta: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      budget_month: { Args: { p_month?: string }; Returns: Json };
      card_workspace: { Args: Record<PropertyKey, never>; Returns: Json };
      check_wallet_closings: { Args: { ids: string[] }; Returns: undefined };
      post_card_operation: { Args: { entry: Json }; Returns: undefined };
      save_transaction: {
        Args: { p_data: Json; p_id: string; p_revision: number };
        Returns: undefined;
      };
      seed_categories: { Args: { owner_id: string }; Returns: undefined };
      set_card_deleted: {
        Args: { card_id: string; deleted: boolean };
        Returns: boolean;
      };
      transaction_page: { Args: { filters: Json }; Returns: Json };
    };
    Enums: {
      account_color: 'green' | 'blue' | 'purple' | 'orange' | 'pink';
      account_currency: 'NIO' | 'USD';
      account_icon: 'wallet' | 'bank' | 'piggy' | 'phone' | 'coins';
      account_kind: 'cash' | 'bank' | 'savings' | 'digital';
      card_brand:
        'visa' | 'mastercard' | 'amex' | 'discover' | 'diners' | 'other';
      category_color: 'green' | 'blue' | 'purple' | 'orange' | 'pink';
      category_icon:
        | 'food'
        | 'car'
        | 'home'
        | 'health'
        | 'fun'
        | 'salary'
        | 'gift'
        | 'sales'
        | 'tag';
      category_kind: 'expense' | 'income';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      account_color: ['green', 'blue', 'purple', 'orange', 'pink'],
      account_currency: ['NIO', 'USD'],
      account_icon: ['wallet', 'bank', 'piggy', 'phone', 'coins'],
      account_kind: ['cash', 'bank', 'savings', 'digital'],
      card_brand: ['visa', 'mastercard', 'amex', 'discover', 'diners', 'other'],
      category_color: ['green', 'blue', 'purple', 'orange', 'pink'],
      category_icon: [
        'food',
        'car',
        'home',
        'health',
        'fun',
        'salary',
        'gift',
        'sales',
        'tag',
      ],
      category_kind: ['expense', 'income'],
    },
  },
} as const;
