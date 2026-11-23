package routes

import (
	"backend/models"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func (h *Handler) CreateComment(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req models.CreateCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	content := strings.TrimSpace(req.Content)
	if content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "content is required"})
		return
	}

	var article models.Article
	if err := h.DB.
		Where("slug = ?", c.Param("slug")).
		Where("published_at IS NOT NULL AND published_at <= ?", time.Now()).
		First(&article).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	if article.CommentsLocked {
		c.JSON(http.StatusForbidden, gin.H{"error": "comments are locked for this article"})
		return
	}

	comment := models.Comment{
		ArticleID: article.ID,
		AuthorID:  userIDVal.(uint),
		Content:   content,
		Status:    models.CommentVisible,
	}
	if err := h.DB.Create(&comment).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create comment"})
		return
	}
	if err := h.DB.Preload("Author").First(&comment, comment.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not reload comment"})
		return
	}

	c.JSON(http.StatusCreated, comment)
}

func (h *Handler) CreateCommentReply(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var req models.CreateCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	content := strings.TrimSpace(req.Content)
	if content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "content is required"})
		return
	}

	var parent models.Comment
	if err := h.DB.First(&parent, "id = ?", c.Param("commentID")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "parent comment not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load parent comment"})
		return
	}
	if parent.Status != models.CommentVisible {
		c.JSON(http.StatusForbidden, gin.H{"error": "cannot reply to this comment"})
		return
	}

	var article models.Article
	if err := h.DB.Select("id", "comments_locked").
		First(&article, "id = ?", parent.ArticleID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}
	if article.CommentsLocked {
		c.JSON(http.StatusForbidden, gin.H{"error": "comments are locked for this article"})
		return
	}

	reply := models.Comment{
		ArticleID: parent.ArticleID,
		AuthorID:  userIDVal.(uint),
		ParentID:  &parent.ID,
		Content:   content,
		Status:    models.CommentVisible,
	}
	if err := h.DB.Create(&reply).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create reply"})
		return
	}
	if err := h.DB.Preload("Author").First(&reply, reply.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not reload reply"})
		return
	}

	c.JSON(http.StatusCreated, reply)
}

func (h *Handler) DeleteOwnComment(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	roleVal, roleExists := c.Get("role")
	if !roleExists {
		c.JSON(http.StatusForbidden, gin.H{"error": "missing role"})
		return
	}

	var comment models.Comment
	if err := h.DB.First(&comment, "id = ?", c.Param("commentID")).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "comment not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load comment"})
		return
	}

	isAdmin := models.UserRole(roleVal.(string)) == models.RoleAdmin
	if !isAdmin && comment.AuthorID != userIDVal.(uint) {
		c.JSON(http.StatusForbidden, gin.H{"error": "you can only delete your own comments"})
		return
	}

	if comment.Status != models.CommentVisible {
		c.JSON(http.StatusBadRequest, gin.H{"error": "comment is already deleted"})
		return
	}

	if err := h.DB.Model(&comment).Update("status", models.CommentHidden).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not delete comment"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}
