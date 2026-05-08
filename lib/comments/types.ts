export interface CommentRow {
  id: string
  annonce_id: string
  user_id: string
  contenu: string
  edited_at: string | null
  deleted_at: string | null
  is_flagged: boolean
  created_at: string
}

export interface CommentWithAuthor extends CommentRow {
  author_nom: string | null
  author_photo: string | null
}
