package routes

import (
	"backend/models"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type articleReactionOption struct {
	Kind  models.ArticleReactionKind `json:"kind"`
	Emoji string                     `json:"emoji"`
	Label string                     `json:"label"`
}

type articleReactionCount struct {
	Kind  models.ArticleReactionKind `json:"kind"`
	Count int64                      `json:"count"`
}

type articleReactionSummary struct {
	Options       []articleReactionOption      `json:"options"`
	Counts        []articleReactionCount       `json:"counts"`
	UserReactions []models.ArticleReactionKind `json:"userReactions,omitempty"`
}

var supportedArticleReactions = []articleReactionOption{
	{Kind: models.ReactionLike, Emoji: "+", Label: "Like"},
	{Kind: models.ReactionThumbsUp, Emoji: "👍", Label: "Approve"},
	{Kind: models.ReactionThumbsDown, Emoji: "👎", Label: "Disagree"},
	{Kind: models.ReactionHeart, Emoji: "❤️", Label: "Love"},
	{Kind: models.ReactionSpeakUp, Emoji: "🗣️", Label: "Speak up"},
	{Kind: models.ReactionCelebrate, Emoji: "🎉", Label: "Celebrate"},
	{Kind: models.ReactionFire, Emoji: "🔥", Label: "Fire"},
	{Kind: models.ReactionThinking, Emoji: "🤔", Label: "Thinking"},
}

func articleReactionAllowed(kind models.ArticleReactionKind) bool {
	for _, option := range supportedArticleReactions {
		if option.Kind == kind {
			return true
		}
	}
	return false
}

func (h *Handler) findPublishedArticleBySlug(slug string) (models.Article, error) {
	var article models.Article
	err := h.DB.
		Where("slug = ?", slug).
		Where("published_at IS NOT NULL AND published_at <= ?", time.Now()).
		First(&article).Error
	return article, err
}

func (h *Handler) buildArticleReactionSummary(articleID uint, userID *uint) (articleReactionSummary, error) {
	summary := articleReactionSummary{
		Options: supportedArticleReactions,
		Counts:  make([]articleReactionCount, 0, len(supportedArticleReactions)),
	}

	var counts []articleReactionCount
	if err := h.DB.Model(&models.ArticleReaction{}).
		Select("kind, count(*) AS count").
		Where("article_id = ?", articleID).
		Group("kind").
		Scan(&counts).Error; err != nil {
		return summary, err
	}
	summary.Counts = counts

	if userID != nil {
		if err := h.DB.Model(&models.ArticleReaction{}).
			Where("article_id = ? AND user_id = ?", articleID, *userID).
			Pluck("kind", &summary.UserReactions).Error; err != nil {
			return summary, err
		}
	}

	return summary, nil
}

func (h *Handler) syncArticleHeartCount(articleID uint) error {
	var count int64
	if err := h.DB.Model(&models.ArticleReaction{}).
		Where("article_id = ? AND kind = ?", articleID, models.ReactionHeart).
		Count(&count).Error; err != nil {
		return err
	}

	return h.DB.Model(&models.Article{}).
		Where("id = ?", articleID).
		Update("heart_count", int(count)).Error
}

func (h *Handler) GetArticleReactions(c *gin.Context) {
	article, err := h.findPublishedArticleBySlug(c.Param("slug"))
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	summary, err := h.buildArticleReactionSummary(article.ID, nil)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load reactions"})
		return
	}

	c.JSON(http.StatusOK, summary)
}

func (h *Handler) GetOwnArticleReactions(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	article, err := h.findPublishedArticleBySlug(c.Param("slug"))
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	userID := userIDVal.(uint)
	summary, err := h.buildArticleReactionSummary(article.ID, &userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load reactions"})
		return
	}

	c.JSON(http.StatusOK, summary)
}

func (h *Handler) ToggleArticleReaction(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req models.ToggleArticleReactionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if !articleReactionAllowed(req.Kind) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "unsupported reaction"})
		return
	}

	article, err := h.findPublishedArticleBySlug(c.Param("slug"))
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	userID := userIDVal.(uint)
	err = h.DB.Transaction(func(tx *gorm.DB) error {
		var existing models.ArticleReaction
		findErr := tx.Where("article_id = ? AND user_id = ? AND kind = ?", article.ID, userID, req.Kind).
			First(&existing).Error
		switch findErr {
		case nil:
			if err := tx.Delete(&existing).Error; err != nil {
				return err
			}
		case gorm.ErrRecordNotFound:
			reaction := models.ArticleReaction{
				ArticleID: article.ID,
				UserID:    userID,
				Kind:      req.Kind,
			}
			if err := tx.Create(&reaction).Error; err != nil {
				return err
			}
		default:
			return findErr
		}
		return nil
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update reaction"})
		return
	}
	if err := h.syncArticleHeartCount(article.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not sync reaction counts"})
		return
	}

	summary, err := h.buildArticleReactionSummary(article.ID, &userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load reactions"})
		return
	}

	c.JSON(http.StatusOK, summary)
}
