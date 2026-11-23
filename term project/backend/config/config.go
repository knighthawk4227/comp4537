package config

import (
	"backend/utils"
	"os"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	ListenAddr   string   `env:"LISTEN_ADDR"`
	FrontendURL  []string `env:"FRONTEND_URL"`
	DatabaseURL  string   `env:"DATABASE_URL"`
	JWTSecret    string   `env:"JWT_SECRET"`
	JWTTTLHours  int      `env:"JWT_TTL_HOURS"`
	SMTPHost     string   `env:"SMTP_HOST"`
	SMTPPort     int      `env:"SMTP_PORT"`
	SMTPUsername string   `env:"SMTP_USERNAME"`
	SMTPPassword string   `env:"SMTP_PASSWORD"`
	SMTPFrom     string   `env:"SMTP_FROM"`
}

func Load() *Config {
	utils.LogInfo("[Config] Loading environment configuration")

	// Load .env file only in development
	if err := godotenv.Load(); err == nil {
		utils.LogInfo("[Config] Loaded .env file successfully")
	} else {
		utils.LogWarn("[Config] No .env file found, using system environment variables")
	}

	frontendEnv := getEnv("FRONTEND_URL", "http://localhost:5173")

	// Split comma-separated URLs into slice
	var frontendURLs []string
	for _, url := range strings.Split(frontendEnv, ",") {
		url = strings.TrimSpace(url)
		if url != "" {
			frontendURLs = append(frontendURLs, url)
		}
	}
	if len(frontendURLs) == 0 {
		frontendURLs = []string{"http://localhost:5173"}
		utils.LogWarn("[Config] FRONTEND_URL missing, defaulting to %s", frontendURLs[0])
	}

	cfg := &Config{
		ListenAddr:   getEnv("LISTEN_ADDR", ":8080"),
		FrontendURL:  frontendURLs,
		DatabaseURL:  mustGetEnv("DATABASE_URL"),
		JWTSecret:    getEnv("JWT_SECRET", "common-ground-demo-secret"),
		JWTTTLHours:  getEnvInt("JWT_TTL_HOURS", 72),
		SMTPHost:     getEnv("SMTP_HOST", ""),
		SMTPPort:     getEnvInt("SMTP_PORT", 587),
		SMTPUsername: getEnv("SMTP_USERNAME", ""),
		SMTPPassword: getEnv("SMTP_PASSWORD", ""),
		SMTPFrom:     getEnv("SMTP_FROM", ""),
	}

	utils.LogSuccess("[Config] Configuration loaded successfully")
	utils.LogInfo("[Config] Listen: %s | Frontend: %v", cfg.ListenAddr, cfg.FrontendURL)

	return cfg
}

func mustGetEnv(key string) string {
	val := os.Getenv(key)
	if val == "" {
		utils.LogError("[Config] Missing required environment variable: %s", key)
		panic("missing required environment variable: " + key)
	}
	return val
}

func getEnv(key, def string) string {
	val := os.Getenv(key)
	if val == "" {
		utils.LogWarn("[Config] Using default value for %s: %s", key, def)
		return def
	}
	return val
}

func getEnvInt(key string, def int) int {
	val := os.Getenv(key)
	if val == "" {
		utils.LogWarn("[Config] Using default value for %s: %d", key, def)
		return def
	}

	parsed, err := strconv.Atoi(val)
	if err != nil {
		utils.LogWarn("[Config] Invalid integer for %s, defaulting to %d", key, def)
		return def
	}

	return parsed
}
