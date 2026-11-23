package main

import (
	"os"
	"os/signal"
	"syscall"
	"time"

	"backend/config"
	"backend/database"
	"backend/middleware"
	"backend/routes"
	"backend/utils"

	"github.com/gin-gonic/gin"
)

func main() {
	utils.InitSessionLogger()
	utils.LogInfo("[Main] Starting API service...")

	cfg := config.Load()

	// Connect DB
	db, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		os.Exit(1)
	}

	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
		utils.LogInfo("[Main] Gin set to Release mode (default)")
	} else {
		utils.LogInfo("[Main] Gin mode: %s", os.Getenv("GIN_MODE"))
	}

	// Create router & setup middleware
	// Can add more middlewares here like auth, etc.
	router := gin.New()
	router.Use(
		middleware.CORSMiddleware(cfg),
		middleware.RateLimitMiddleware("global", 5, 15),
		gin.Recovery(),
	)

	handler := routes.NewHandler(db, cfg)
	if err := handler.LoadIssues(); err != nil {
		panic(err)
	}
	router.SetTrustedProxies([]string{"127.0.0.1", "::1"})

	utils.LogInfo("[Main] Registering routes...")
	routes.RegisterRoutes(router, handler)

	for _, r := range router.Routes() {
		utils.LogInfo("[Router] %-6s %s", r.Method, r.Path)
	}
	utils.LogSuccess("[Main] All routes registered successfully")
	utils.LogSuccess("[Main] API ready on %s | Frontend=%s",
		cfg.ListenAddr, cfg.FrontendURL[0])

	// Start API
	go func() {
		utils.LogSuccess("[Main] Server running on %s", cfg.ListenAddr)
		if err := router.Run(cfg.ListenAddr); err != nil {
			utils.LogError("[Main] Failed to start API: %v", err)
			os.Exit(1)
		}
	}()

	// shutdown neatly
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	utils.LogWarn("[Main] Shutdown signal received — cleaning up...")

	database.Close(db)
	time.Sleep(1 * time.Second)

	utils.LogSuccess("[Main] API shutdown gracefully")
}
