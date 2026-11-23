package models

import "time"

type UserRole string

const (
	RoleUser      UserRole = "user"
	RoleModerator UserRole = "moderator"
	RoleAdmin     UserRole = "admin"
)

type ArticleStatus string

const (
	ArticlePublished ArticleStatus = "published"
)

type CommentStatus string

const (
	CommentVisible CommentStatus = "visible"
	CommentHidden  CommentStatus = "hidden"
	CommentPending CommentStatus = "pending"
)

type ArticleReactionKind string

const (
	ReactionLike       ArticleReactionKind = "like"
	ReactionThumbsUp   ArticleReactionKind = "thumbs_up"
	ReactionThumbsDown ArticleReactionKind = "thumbs_down"
	ReactionHeart      ArticleReactionKind = "heart"
	ReactionSpeakUp    ArticleReactionKind = "speak_up"
	ReactionCelebrate  ArticleReactionKind = "celebrate"
	ReactionFire       ArticleReactionKind = "fire"
	ReactionThinking   ArticleReactionKind = "thinking"
)

type MediaType string

const (
	MediaImage MediaType = "image"
	MediaPDF   MediaType = "pdf"
)

type Event struct {
	ID uint `gorm:"primaryKey" json:"id"`

	Title       string `gorm:"not null" json:"title"`
	Slug        string `gorm:"uniqueIndex;not null" json:"slug"`
	Summary     string `gorm:"type:text" json:"summary"`
	Description string `gorm:"type:text" json:"description"`
	Category    string `gorm:"index" json:"category"`
	Host        string `json:"host"`
	Location    string `json:"location"`

	StartsAt time.Time  `gorm:"index;not null" json:"startsAt"`
	EndsAt   *time.Time `json:"endsAt,omitempty"`
	Timezone string     `gorm:"not null;default:'America/Vancouver'" json:"timezone"`

	CoverImageID  *uint       `json:"coverImageId,omitempty"`
	CoverImage    *MediaAsset `gorm:"foreignKey:CoverImageID" json:"coverImage,omitempty"`
	CoverImageURL string      `json:"coverImageUrl,omitempty"`
	IsPublished   bool        `gorm:"not null;default:true" json:"isPublished"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type UpsertEventRequest struct {
	Title         string `json:"title" binding:"required"`
	Summary       string `json:"summary"`
	Description   string `json:"description"`
	Category      string `json:"category"`
	Host          string `json:"host"`
	Location      string `json:"location"`
	StartsAt      string `json:"startsAt" binding:"required"`
	EndsAt        string `json:"endsAt"`
	Timezone      string `json:"timezone"`
	CoverImageID  *uint  `json:"coverImageId"`
	CoverImageURL string `json:"coverImageUrl"`
	IsPublished   bool   `json:"isPublished"`
}

type LiveStream struct {
	ID          uint   `gorm:"primaryKey" json:"id"`
	IsLive      bool   `gorm:"not null" json:"isLive"`
	StreamURL   string `gorm:"not null" json:"streamUrl"`
	Title       string `gorm:"not null;default:'None'" json:"title"`
	Description string `gorm:"not null;default:''" json:"description"`
}

type UpdateLiveStreamRequest struct {
	IsLive      bool   `json:"isLive"`
	StreamURL   string `json:"streamUrl" binding:"required"`
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
}

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Username     string    `gorm:"uniqueIndex;not null" json:"username"`
	Email        string    `gorm:"uniqueIndex" json:"email,omitempty"`
	Bio          string    `gorm:"type:varchar(200)" json:"bio"`
	PasswordHash string    `gorm:"not null" json:"-"`
	Role         UserRole  `gorm:"type:varchar(32);not null;default:'user'" json:"role"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

type Article struct {
	ID uint `gorm:"primaryKey" json:"id"`

	Author string `gorm:"not null" json:"author"`

	Title       string `gorm:"not null" json:"title"`
	Slug        string `gorm:"uniqueIndex;not null" json:"slug"`
	Description string `json:"description"`
	Category    string `gorm:"index" json:"category"`
	ContentHTML string `gorm:"type:text;not null" json:"contentHtml"`

	CoverImageID  *uint       `json:"coverImageId,omitempty"`
	CoverImage    *MediaAsset `gorm:"foreignKey:CoverImageID" json:"coverImage,omitempty"`
	CoverImageURL string      `json:"coverImageUrl,omitempty"`

	HeartCount  int        `gorm:"not null;default:0" json:"heartCount"`
	PublishedAt *time.Time `gorm:"index" json:"publishedAt,omitempty"`

	Showcased      bool `gorm:"not null;default:false" json:"showcased"`
	ShowcaseOrder  int  `gorm:"not null;default:0" json:"showcaseOrder"`
	CommentsLocked bool `gorm:"not null;default:false" json:"commentsLocked"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`

	Comments  []Comment         `gorm:"foreignKey:ArticleID" json:"comments,omitempty"`
	Reactions []ArticleReaction `gorm:"foreignKey:ArticleID" json:"reactions,omitempty"`
}

type ArticleReaction struct {
	ID uint `gorm:"primaryKey" json:"id"`

	ArticleID uint    `gorm:"uniqueIndex:idx_article_reaction_user_kind;index;not null" json:"articleId"`
	Article   Article `gorm:"foreignKey:ArticleID" json:"-"`

	UserID uint `gorm:"uniqueIndex:idx_article_reaction_user_kind;index;not null" json:"userId"`
	User   User `gorm:"foreignKey:UserID" json:"-"`

	Kind ArticleReactionKind `gorm:"type:varchar(32);uniqueIndex:idx_article_reaction_user_kind;index;not null" json:"kind"`

	CreatedAt time.Time `json:"createdAt"`
}

type Comment struct {
	ID uint `gorm:"primaryKey" json:"id"`

	ArticleID uint    `gorm:"index;not null" json:"articleId"`
	Article   Article `gorm:"foreignKey:ArticleID" json:"-"`

	AuthorID uint `gorm:"index;not null" json:"authorId"`
	Author   User `gorm:"foreignKey:AuthorID" json:"author,omitempty"`

	// Nullable parent ID allows comments on comments.
	ParentID *uint     `gorm:"index" json:"parentId,omitempty"`
	Parent   *Comment  `gorm:"foreignKey:ParentID" json:"-"`
	Replies  []Comment `gorm:"foreignKey:ParentID" json:"replies,omitempty"`

	Content string        `gorm:"type:text;not null" json:"content"`
	Status  CommentStatus `gorm:"type:varchar(32);index;not null;default:'visible'" json:"status"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type MediaAsset struct {
	ID uint `gorm:"primaryKey" json:"id"`

	UploaderID uint `gorm:"index;not null" json:"uploaderId"`
	Uploader   User `gorm:"foreignKey:UploaderID" json:"-"`

	ArticleID *uint    `gorm:"index" json:"articleId,omitempty"`
	Article   *Article `gorm:"foreignKey:ArticleID" json:"-"`

	Type MediaType `gorm:"type:varchar(32);index;not null" json:"type"`

	OriginalFilename string `json:"originalFilename"`
	StorageKey       string `gorm:"uniqueIndex;not null" json:"storageKey"`
	MimeType         string `json:"mimeType"`
	SizeBytes        int64  `json:"sizeBytes"`

	AltText string `json:"altText,omitempty"`

	CreatedAt time.Time `json:"createdAt"`
}

type ArchivedPDF struct {
	ID uint `gorm:"primaryKey" json:"id"`

	Title       string     `gorm:"not null;index" json:"title"`
	Description string     `json:"description"`
	IssueNumber *int       `gorm:"index" json:"issueNumber,omitempty"`
	PublishedAt *time.Time `gorm:"index" json:"publishedAt,omitempty"`

	StorageKey       string `gorm:"uniqueIndex;not null" json:"storageKey"`
	OriginalFilename string `json:"originalFilename"`
	MimeType         string `gorm:"not null;default:'application/pdf'" json:"mimeType"`
	SizeBytes        int64  `json:"sizeBytes"`

	CoverImageID *uint       `json:"coverImageId,omitempty"`
	CoverImage   *MediaAsset `gorm:"foreignKey:CoverImageID" json:"coverImage,omitempty"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type CreateArticleRequest struct {
	Author        string `json:"author"`
	Title         string `json:"title" binding:"required"`
	Description   string `json:"description"`
	ContentHTML   string `json:"contentHtml"`
	ContentMd     string `json:"contentMd"`
	ContentMD     string `json:"contentMD"`
	Category      string `json:"category"`
	CoverImageID  uint   `json:"coverImageId"`
	CoverImageURL string `json:"coverImageUrl"`
}

func (r CreateArticleRequest) NormalizedContent() string {
	if r.ContentHTML != "" {
		return r.ContentHTML
	}
	if r.ContentMd != "" {
		return r.ContentMd
	}
	return r.ContentMD
}

type SignupRequest struct {
	Username string `json:"username" binding:"required,min=3"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

type LoginRequest struct {
	Identifier string `json:"identifier" binding:"required"`
	Password   string `json:"password" binding:"required"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type UpdateProfileRequest struct {
	Username string `json:"username" binding:"omitempty,min=3"`
	Bio      string `json:"bio" binding:"omitempty,max=200"`
}

type CreateCommentRequest struct {
	Content string `json:"content" binding:"required"`
}

type ToggleArticleReactionRequest struct {
	Kind ArticleReactionKind `json:"kind" binding:"required"`
}

type PasswordResetToken struct {
	ID        uint      `gorm:"primaryKey"`
	UserID    uint      `gorm:"not null;index"`
	User      User      `gorm:"foreignKey:UserID"`
	Token     string    `gorm:"uniqueIndex;not null"`
	ExpiresAt time.Time `gorm:"not null"`
	Used      bool      `gorm:"default:false"`
	CreatedAt time.Time
}

type ForgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	Token    string `json:"token" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
}
