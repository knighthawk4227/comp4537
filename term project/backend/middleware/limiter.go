package middleware

import (
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"

	"backend/utils"
)

type rateLimiterStore struct {
	limiters map[string]*clientLimiter
	mu       sync.Mutex

	rate  rate.Limit
	burst int
	ttl   time.Duration
}

type clientLimiter struct {
	limiter  *rate.Limiter
	lastSeen time.Time
}

func newRateLimiterStore(r rate.Limit, burst int, ttl time.Duration) *rateLimiterStore {
	rl := &rateLimiterStore{
		limiters: make(map[string]*clientLimiter),
		rate:     r,
		burst:    burst,
		ttl:      ttl,
	}

	go rl.cleanupLoop(10 * time.Minute)

	return rl
}

func (rl *rateLimiterStore) getLimiter(key string) *rate.Limiter {
	now := time.Now()

	rl.mu.Lock()
	defer rl.mu.Unlock()

	cl, exists := rl.limiters[key]
	if !exists {
		cl = &clientLimiter{
			limiter:  rate.NewLimiter(rl.rate, rl.burst),
			lastSeen: now,
		}
		rl.limiters[key] = cl
		return cl.limiter
	}

	cl.lastSeen = now
	return cl.limiter
}

func (rl *rateLimiterStore) cleanupLoop(interval time.Duration) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	for range ticker.C {
		rl.cleanup()
	}
}

func (rl *rateLimiterStore) cleanup() {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	for key, cl := range rl.limiters {
		if time.Since(cl.lastSeen) > rl.ttl {
			delete(rl.limiters, key)
		}
	}
}

func isStaticRoute(path string) bool {
	return strings.Contains(path, "/static/")
}

func RateLimitMiddleware(name string, r rate.Limit, burst int) gin.HandlerFunc {
	store := newRateLimiterStore(r, burst, 30*time.Minute)

	utils.LogInfo(
		"[RateLimiter] %s initialized: %.2f req/sec, burst=%d",
		name,
		r,
		burst,
	)

	return func(c *gin.Context) {
		if c.Request.Method == http.MethodOptions {
			c.Next()
			return
		}

		if isStaticRoute(c.Request.URL.Path) {
			c.Next()
			return
		}

		key := c.ClientIP()
		limiter := store.getLimiter(key)

		if !limiter.Allow() {
			utils.LogWarn(
				"[RateLimiter] %s limit exceeded for IP=%s",
				name,
				c.ClientIP(),
			)

			c.Header("Retry-After", "10")
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error": "too many requests, please slow down",
			})
			return
		}

		c.Next()
	}
}
