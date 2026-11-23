package routes

import (
	"time"

	"backend/middleware"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

func RegisterRoutes(router *gin.Engine, h *Handler) {
	api := router.Group("/api")

	commentLimiter := middleware.RateLimitMiddleware("comments", rate.Every(10*time.Second), 3)
	uploadLimiter := middleware.RateLimitMiddleware("uploads", rate.Every(10*time.Second), 3)

	// Cleanup for all unused images
	StartImageCleanupJob(h.DB)
	StartExpiredEventCleanupJob(h.DB)

	api.GET("/status", h.Status)
	api.POST("/auth/signup", h.Signup)
	api.POST("/auth/login", h.Login)
	api.POST("/auth/forgot-password", h.ForgotPassword)
	api.POST("/auth/reset-password", h.ResetPassword)

	// Public article reading
	api.GET("/articles", h.ListPublishedArticles)
	api.GET("/articles/:slug", h.GetPublishedArticle)
	api.GET("/articles/:slug/comments", h.ListArticleComments)
	api.GET("/articles/:slug/reactions", h.GetArticleReactions)
	api.GET("/events", h.ListEvents)
	api.GET("/events/:identifier", h.GetEvent)
	api.GET("/live-stream", h.GetLiveStream)
	router.Static("/uploads", "./uploads")

	// Public archive reading
	api.GET("/archive", h.GetArchivedPDF)
	router.Static("/static/issues", "./.archive/issues")
	router.Static("/static/images", "./.archive/imgs")

	// Authenticated user routes
	auth := api.Group("/")
	auth.Use(middleware.IsLoggedIn(h.Cfg.JWTSecret))
	{
		auth.GET("/me", h.GetMe)
		auth.GET("/me/stats", h.GetMeStats)

		auth.POST("/articles/:slug/comments", commentLimiter, h.CreateComment)
		auth.GET("/articles/:slug/reactions/me", h.GetOwnArticleReactions)
		auth.POST("/articles/:slug/reactions", h.ToggleArticleReaction)
		auth.POST("/comments/:commentID/replies", commentLimiter, h.CreateCommentReply)
		auth.DELETE("/comments/:commentID", h.DeleteOwnComment)

		auth.PATCH("/me", h.UpdateMe)
	}

	admin := api.Group("/admin")
	admin.Use(middleware.IsLoggedIn(h.Cfg.JWTSecret), middleware.RequireAdmin())
	{
		admin.GET("/events", h.ListAdminEvents)
		admin.POST("/events", h.CreateAdminEvent)
		admin.PUT("/events/:identifier", h.UpdateAdminEvent)
		admin.DELETE("/events/:identifier", h.DeleteAdminEvent)
		admin.GET("/stats", h.GetAdminStats)
		admin.GET("/articles", h.ListAdminArticles)
		admin.POST("/articles/publish", h.PublishArticle)
		admin.PUT("/articles/:slug", h.UpdateAdminArticle)
		admin.DELETE("/articles/:slug", h.DeleteAdminArticle)
		admin.POST("/archive", uploadLimiter, h.UploadArchivedPDF)
		admin.DELETE("/archive/:filename", h.DeleteArchivedPDF)
		auth.POST("/media/images", uploadLimiter, h.UploadImage)
		admin.PUT("/live-stream", h.UpdateLiveStream)
	}
}
