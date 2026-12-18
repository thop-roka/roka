
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "app_settings": {
                  Row: {
                    "id": number,"theme": NonNullable<Json>,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"theme"?: NonNullable<Json>,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "id"?: number,"theme"?: NonNullable<Json>,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "app_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                },"change_log": {
                  Row: {
                    "at": string,"comment": string | null,"entity": string,"id": number,"member_id": string | null,"new_value": string | null,"old_value": string | null,"rehearsal_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"comment"?: string | null,"entity": string,"id"?: never,"member_id"?: string | null,"new_value"?: string | null,"old_value"?: string | null,"rehearsal_id"?: string | null
                  }
                  Update: {
                    "at"?: string,"comment"?: string | null,"entity"?: string,"id"?: never,"member_id"?: string | null,"new_value"?: string | null,"old_value"?: string | null,"rehearsal_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "change_log_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "change_log_rehearsal_id_fkey"
      columns: ["rehearsal_id"]
isOneToOne: false
      referencedRelation: "rehearsal"
      referencedColumns: ["id"]
    }
                  ]
                },"cleaning": {
                  Row: {
                    "comment": string | null,"member_id": string,"rehearsal_id": string,"status": Database["public"]['Enums']["cleaning_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment"?: string | null,"member_id": string,"rehearsal_id": string,"status": Database["public"]['Enums']["cleaning_status"],"updated_at"?: string
                  }
                  Update: {
                    "comment"?: string | null,"member_id"?: string,"rehearsal_id"?: string,"status"?: Database["public"]['Enums']["cleaning_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cleaning_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cleaning_rehearsal_id_fkey"
      columns: ["rehearsal_id"]
isOneToOne: false
      referencedRelation: "rehearsal"
      referencedColumns: ["id"]
    }
                  ]
                },"lettuce": {
                  Row: {
                    "archived": boolean,"created_at": string,"created_by": string | null,"deadline": string,"for_everyone": boolean,"id": string,"name": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"created_at"?: string,"created_by"?: string | null,"deadline": string,"for_everyone"?: boolean,"id"?: string,"name": string,"url": string
                  }
                  Update: {
                    "archived"?: boolean,"created_at"?: string,"created_by"?: string | null,"deadline"?: string,"for_everyone"?: boolean,"id"?: string,"name"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lettuce_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                },"lettuce_done": {
                  Row: {
                    "done_at": string,"lettuce_id": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"lettuce_id": string,"member_id": string
                  }
                  Update: {
                    "done_at"?: string,"lettuce_id"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lettuce_done_lettuce_id_fkey"
      columns: ["lettuce_id"]
isOneToOne: false
      referencedRelation: "lettuce"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lettuce_done_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                },"member": {
                  Row: {
                    "active": boolean,"can_archive_lettuces": boolean,"can_cancel_rehearsals": boolean,"created_at": string,"id": string,"is_coordinator": boolean,"name": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"can_archive_lettuces"?: boolean,"can_cancel_rehearsals"?: boolean,"created_at"?: string,"id"?: string,"is_coordinator"?: boolean,"name": string,"phone"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"can_archive_lettuces"?: boolean,"can_cancel_rehearsals"?: boolean,"created_at"?: string,"id"?: string,"is_coordinator"?: boolean,"name"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"minutes_photo": {
                  Row: {
                    "created_at": string,"id": string,"path": string,"rehearsal_id": string,"text": string | null,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"path": string,"rehearsal_id": string,"text"?: string | null,"uploaded_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"path"?: string,"rehearsal_id"?: string,"text"?: string | null,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "minutes_photo_rehearsal_id_fkey"
      columns: ["rehearsal_id"]
isOneToOne: false
      referencedRelation: "rehearsal"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "minutes_photo_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                },"one_day_week": {
                  Row: {
                    "created_at": string,"member_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"member_id": string,"week_start": string
                  }
                  Update: {
                    "created_at"?: string,"member_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "one_day_week_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                },"participation": {
                  Row: {
                    "comment": string | null,"member_id": string,"rehearsal_id": string,"role": Database["public"]['Enums']["participation_role"],"status": Database["public"]['Enums']["yes_no"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment"?: string | null,"member_id": string,"rehearsal_id": string,"role": Database["public"]['Enums']["participation_role"],"status": Database["public"]['Enums']["yes_no"],"updated_at"?: string
                  }
                  Update: {
                    "comment"?: string | null,"member_id"?: string,"rehearsal_id"?: string,"role"?: Database["public"]['Enums']["participation_role"],"status"?: Database["public"]['Enums']["yes_no"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "participation_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "participation_rehearsal_id_fkey"
      columns: ["rehearsal_id"]
isOneToOne: false
      referencedRelation: "rehearsal"
      referencedColumns: ["id"]
    }
                  ]
                },"rehearsal": {
                  Row: {
                    "cancelled": boolean,"cleaning_at": string,"date": string,"id": string,"notes": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled"?: boolean,"cleaning_at"?: string,"date": string,"id"?: string,"notes"?: string | null,"starts_at"?: string
                  }
                  Update: {
                    "cancelled"?: boolean,"cleaning_at"?: string,"date"?: string,"id"?: string,"notes"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rehearsal_tag": {
                  Row: {
                    "added_by": string | null,"created_at": string,"rehearsal_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_by"?: string | null,"created_at"?: string,"rehearsal_id": string,"tag_id": string
                  }
                  Update: {
                    "added_by"?: string | null,"created_at"?: string,"rehearsal_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rehearsal_tag_added_by_fkey"
      columns: ["added_by"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rehearsal_tag_rehearsal_id_fkey"
      columns: ["rehearsal_id"]
isOneToOne: false
      referencedRelation: "rehearsal"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rehearsal_tag_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tag"
      referencedColumns: ["id"]
    }
                  ]
                },"tag": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"key": string,"label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"key": string,"label": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"key"?: string,"label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tag_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "member"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_rehearsal_tag":
{ Args: { "p_label": string,"p_member": string,"p_rehearsal": string }; Returns: string
                           },
"bulk_participation":
{ Args: { "p_member": string,"p_rehearsals": (string)[] }; Returns: number
                           },
"generate_rehearsals":
{ Args: { "weeks"?: number }; Returns: number
                           }
          }
          Enums: {
            "cleaning_status": "yes"|"maybe"|"no","participation_role": "facilitator"|"actor","yes_no": "yes"|"no"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "cleaning_status": ["yes", "maybe", "no"],"participation_role": ["facilitator", "actor"],"yes_no": ["yes", "no"]
          }
        }
} as const
