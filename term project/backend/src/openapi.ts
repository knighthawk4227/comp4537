// OpenAPI 3 description of the implemented API, served with Swagger UI at /doc/.
// Keep in sync with src/routes/*.

const json = (schema: object, example?: unknown) => ({
  'application/json': example === undefined ? { schema } : { schema, example },
});
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const err = (description: string, example: string) => ({
  description,
  content: json(ref('Error'), { error: example }),
});

const E401 = err('Missing, invalid, expired or revoked token', 'Not authenticated');
const E403 = err('Signed in but not an administrator', 'Forbidden');
const E404 = err('No such resource owned by the caller', 'Not found');
const E429 = err('Rate limit hit', 'Too many requests, try again later');
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, example: 12 };
const auth = [{ cookieAuth: [] }, { bearerAuth: [] }];
const usageNote =
  'Counts toward the 20 free calls. Responses carry `X-Api-Calls-Used`, `X-Api-Calls-Limit` and `X-Api-Calls-Exceeded`; ' +
  'past the limit the call still succeeds and `X-Api-Calls-Exceeded` is `true`.';

const ruleExample = {
  id: 12,
  inputText: 'tell me when the black one in size 10 drops under $80',
  variantId: '44012345678901',
  condition: 'price_below',
  thresholdCents: 8000,
  shopDomain: 'example-store.myshopify.com',
  productHandle: 'trail-runner',
  productTitle: 'Trail Runner',
  variantTitle: 'Black / 10',
  currency: 'CAD',
  startPriceCents: 9500,
  lastPriceCents: 9500,
  lastAvailable: true,
  lastCheckedAt: null,
  triggeredAt: null,
  createdAt: '2026-11-29T18:00:00.000Z',
};

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Watch Alerts API',
    version: '1.0.0',
    description:
      'Watch Shopify products for price drops and restocks, described in plain English and turned into rules by AI (Google Gemini). ' +
      'All endpoints are versioned under `/api/v1`. Request and response bodies are JSON; errors are `{ "error": "<message>" }`.\n\n' +
      '**Authentication:** `POST /auth/login` sets an HttpOnly, Secure `token` cookie (JWT, 1 hour). ' +
      'The Chrome extension uses `POST /auth/token` and sends `Authorization: Bearer <jwt>` instead. ' +
      'Changing the password revokes all earlier tokens.\n\n' +
      '**Free calls:** each user gets 20 free calls. Register, login, token, logout, health, docs and CORS preflight requests are not counted.',
  },
  servers: [{ url: '/', description: 'This server' }],
  tags: [
    { name: 'Auth' },
    { name: 'Usage' },
    { name: 'AI' },
    { name: 'Products' },
    { name: 'Rules', description: 'Watch rules (CRUD). Users only see and change their own.' },
    { name: 'Alerts' },
    { name: 'Admin', description: 'Administrator only' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'token' },
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'string' } }, required: ['error'] },
      Ok: { type: 'object', properties: { ok: { type: 'boolean', example: true } } },
      Credentials: {
        type: 'object',
        required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8, maxLength: 200 } },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string', nullable: true },
          email: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin'] },
        },
      },
      Usage: {
        type: 'object',
        properties: {
          totalRequests: { type: 'integer' },
          aiRequests: { type: 'integer' },
          freeLimit: { type: 'integer' },
          remaining: { type: 'integer' },
          exceeded: { type: 'boolean' },
        },
      },
      Variant: {
        type: 'object',
        required: ['id', 'title', 'priceCents', 'available'],
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          priceCents: { type: 'integer' },
          available: { type: 'boolean' },
        },
      },
      Condition: { type: 'string', enum: ['back_in_stock', 'price_below', 'any_price_drop'] },
      Rule: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          inputText: { type: 'string' },
          variantId: { type: 'string' },
          condition: ref('Condition'),
          thresholdCents: { type: 'integer', nullable: true },
          shopDomain: { type: 'string' },
          productHandle: { type: 'string' },
          productTitle: { type: 'string' },
          variantTitle: { type: 'string' },
          currency: { type: 'string', nullable: true },
          startPriceCents: { type: 'integer' },
          lastPriceCents: { type: 'integer', nullable: true },
          lastAvailable: { type: 'boolean', nullable: true },
          lastCheckedAt: { type: 'string', format: 'date-time', nullable: true },
          triggeredAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      NewRule: {
        type: 'object',
        required: [
          'inputText', 'variantId', 'condition', 'shopDomain', 'productId', 'productHandle',
          'productTitle', 'variantTitle', 'priceCents', 'available',
        ],
        properties: {
          inputText: { type: 'string', maxLength: 500 },
          variantId: { type: 'string', pattern: '^\\d{1,20}$' },
          condition: ref('Condition'),
          thresholdCents: { type: 'integer', nullable: true, description: 'Required for price_below' },
          shopDomain: { type: 'string' },
          productId: { type: 'string', pattern: '^\\d{1,20}$' },
          productHandle: { type: 'string' },
          productTitle: { type: 'string' },
          variantTitle: { type: 'string' },
          priceCents: { type: 'integer' },
          currency: { type: 'string', nullable: true, pattern: '^[A-Z]{3}$' },
          available: { type: 'boolean' },
        },
      },
      Alert: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'BIGSERIAL, returned as a string' },
          ruleId: { type: 'integer', nullable: true },
          message: { type: 'string' },
          url: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          seenAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user (role is always "user")',
        requestBody: {
          required: true,
          content: json(
            { allOf: [ref('Credentials'), { type: 'object', properties: { name: { type: 'string', maxLength: 100 } } }] },
            { name: 'Tom', email: 'tom@example.com', password: 'correct-horse-battery' },
          ),
        },
        responses: {
          201: { description: 'Created', content: json(ref('User'), { name: 'Tom', email: 'tom@example.com', role: 'user' }) },
          400: err('Validation failed', 'Password must be at least 8 characters'),
          409: err('Email taken', 'Email already registered'),
          429: E429,
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in; sets the HttpOnly `token` cookie (1 hour)',
        requestBody: { required: true, content: json(ref('Credentials'), { email: 'john@john.com', password: '123' }) },
        responses: {
          200: {
            description: 'Logged in. `Set-Cookie: token=<jwt>; HttpOnly; Secure; SameSite=Lax`',
            content: json(ref('User'), { name: 'John', email: 'john@john.com', role: 'user' }),
          },
          401: err('Wrong email or password', 'Invalid email or password'),
          429: E429,
        },
      },
    },
    '/api/v1/auth/token': {
      post: {
        tags: ['Auth'],
        summary: 'Log in for the Chrome extension; returns a 30-day bearer JWT in the body',
        requestBody: { required: true, content: json(ref('Credentials')) },
        responses: {
          200: { description: 'OK', content: json({}, { token: '<jwt>', email: 'john@john.com', role: 'user' }) },
          401: err('Wrong email or password', 'Invalid email or password'),
          429: E429,
        },
      },
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Clear the session cookie',
        responses: { 200: { description: 'OK', content: json(ref('Ok')) } },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user',
        description: usageNote,
        security: auth,
        responses: {
          200: { description: 'OK', content: json(ref('User'), { id: 1, name: 'John', email: 'john@john.com', role: 'user' }) },
          401: E401,
        },
      },
    },
    '/api/v1/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change password (revokes all other sessions and extension tokens)',
        description: usageNote,
        security: auth,
        requestBody: {
          required: true,
          content: json(
            {
              type: 'object',
              required: ['currentPassword', 'newPassword'],
              properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string', minLength: 8 } },
            },
            { currentPassword: 'old-password', newPassword: 'new-password-123' },
          ),
        },
        responses: {
          200: { description: 'Changed; a fresh cookie is set', content: json(ref('Ok')) },
          400: err('Validation failed', 'New password must be at least 8 characters'),
          401: err('Wrong current password or not signed in', 'Current password is incorrect'),
        },
      },
    },
    '/api/v1/me/usage': {
      get: {
        tags: ['Usage'],
        summary: "The caller's API consumption",
        description: usageNote,
        security: auth,
        responses: {
          200: {
            description: 'OK',
            content: json(ref('Usage'), { totalRequests: 23, aiRequests: 6, freeLimit: 20, remaining: 0, exceeded: true }),
          },
          401: E401,
        },
      },
    },
    '/api/v1/ai/parse-rule': {
      post: {
        tags: ['AI'],
        summary: 'Turn a plain-English request into a validated watch rule (Google Gemini)',
        description:
          usageNote +
          ' The model output is untrusted: the server checks the variant exists, the condition is allowed and a threshold is present for price_below. ' +
          'Nothing is saved; save the rule with `POST /api/v1/rules`.',
        security: auth,
        requestBody: {
          required: true,
          content: json(
            {
              type: 'object',
              required: ['text', 'product'],
              properties: {
                text: { type: 'string', maxLength: 500 },
                product: {
                  type: 'object',
                  required: ['title', 'variants'],
                  properties: { title: { type: 'string' }, variants: { type: 'array', items: ref('Variant') } },
                },
                selectedVariantId: { type: 'string' },
              },
            },
            {
              text: 'tell me when the black one in size 10 drops under $80',
              product: {
                title: 'Trail Runner',
                variants: [
                  { id: '1001', title: 'Black / 10', priceCents: 9500, available: true },
                  { id: '1002', title: 'White / 10', priceCents: 9000, available: true },
                ],
              },
            },
          ),
        },
        responses: {
          200: {
            description: 'Parsed',
            content: json(
              {},
              {
                rule: { variantId: '1001', condition: 'price_below', thresholdCents: 8000 },
                explanation: 'Watching Black / 10 for a price below $80.00',
              },
            ),
          },
          400: err('Bad request body', 'Invalid request: text (max 500 chars) and product with 1-250 variants required'),
          401: E401,
          422: err('The model output failed validation', "Couldn't understand that rule — try rephrasing"),
          429: E429,
          503: err('AI provider unavailable (503, not 502: Cloudflare replaces origin 502s with its own page)', 'The AI service is unavailable right now. Please try again.'),
        },
      },
    },
    '/api/v1/products/lookup': {
      get: {
        tags: ['Products'],
        summary: 'Read a public Shopify product page (variants, prices, stock)',
        description: usageNote,
        security: auth,
        parameters: [
          {
            name: 'url',
            in: 'query',
            required: true,
            schema: { type: 'string' },
            example: 'https://example-store.myshopify.com/products/trail-runner',
          },
        ],
        responses: {
          200: {
            description: 'OK',
            content: json(
              {},
              {
                shopDomain: 'example-store.myshopify.com',
                product: {
                  id: '8123456789',
                  handle: 'trail-runner',
                  title: 'Trail Runner',
                  variants: [{ id: '44012345678901', title: 'Black / 10', priceCents: 9500, available: true }],
                },
              },
            ),
          },
          400: err('Not an https product URL', 'Enter an https:// Shopify product URL containing /products/<name>'),
          401: E401,
          404: err('No such product', 'Product not found on that store'),
          422: err('Not Shopify', 'That page is not a Shopify product'),
          503: err('Store unreachable', 'Could not read that store. Is it a Shopify store?'),
        },
      },
    },
    '/api/v1/rules': {
      get: {
        tags: ['Rules'],
        summary: "List the caller's watch rules",
        description: usageNote,
        security: auth,
        responses: {
          200: { description: 'OK', content: json({ type: 'array', items: ref('Rule') }, [ruleExample]) },
          401: E401,
        },
      },
      post: {
        tags: ['Rules'],
        summary: 'Create a watch rule',
        description: usageNote + ' At most 50 watches per user.',
        security: auth,
        requestBody: {
          required: true,
          content: json(ref('NewRule'), {
            inputText: 'tell me when the black one in size 10 drops under $80',
            variantId: '44012345678901',
            condition: 'price_below',
            thresholdCents: 8000,
            shopDomain: 'example-store.myshopify.com',
            productId: '8123456789',
            productHandle: 'trail-runner',
            productTitle: 'Trail Runner',
            variantTitle: 'Black / 10',
            priceCents: 9500,
            currency: 'CAD',
            available: true,
          }),
        },
        responses: {
          201: { description: 'Created', content: json(ref('Rule'), ruleExample) },
          400: err('Validation failed', 'Invalid rule'),
          401: E401,
          409: err('Duplicate or limit reached', 'You are already watching this.'),
        },
      },
    },
    '/api/v1/rules/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Rules'],
        summary: 'Get one of your rules',
        description: usageNote,
        security: auth,
        responses: {
          200: { description: 'OK', content: json(ref('Rule'), ruleExample) },
          400: err('Bad id', 'Invalid id'),
          401: E401,
          404: E404,
        },
      },
      patch: {
        tags: ['Rules'],
        summary: 'Update a rule (re-arms it)',
        description: usageNote + ' Only `inputText`, `condition` and `thresholdCents` may be sent; any other field gives 400.',
        security: auth,
        requestBody: {
          required: true,
          content: json(
            {
              type: 'object',
              additionalProperties: false,
              properties: {
                inputText: { type: 'string', maxLength: 500 },
                condition: ref('Condition'),
                thresholdCents: { type: 'integer', nullable: true },
              },
            },
            { condition: 'price_below', thresholdCents: 7000 },
          ),
        },
        responses: {
          200: { description: 'Updated', content: json(ref('Rule'), { ...ruleExample, thresholdCents: 7000 }) },
          400: err('Validation failed', 'thresholdCents is required for price_below'),
          401: E401,
          404: E404,
        },
      },
      delete: {
        tags: ['Rules'],
        summary: 'Delete a rule',
        description: usageNote,
        security: auth,
        responses: {
          200: { description: 'Deleted', content: json(ref('Ok')) },
          400: err('Bad id', 'Invalid id'),
          401: E401,
          404: E404,
        },
      },
    },
    '/api/v1/rules/{id}/rearm': {
      parameters: [idParam],
      post: {
        tags: ['Rules'],
        summary: 'Re-arm a triggered rule from the latest price',
        description: usageNote,
        security: auth,
        responses: { 200: { description: 'OK', content: json(ref('Ok')) }, 401: E401, 404: E404 },
      },
    },
    '/api/v1/rules/check-now': {
      post: {
        tags: ['Rules'],
        summary: "Check the caller's untriggered watches right away",
        description: usageNote,
        security: auth,
        responses: {
          200: { description: 'Number of products checked', content: json({}, { checked: 2 }) },
          401: E401,
          429: E429,
        },
      },
    },
    '/api/v1/alerts': {
      get: {
        tags: ['Alerts'],
        summary: "The caller's 50 most recent alerts",
        description: usageNote,
        security: auth,
        parameters: [{ name: 'unseen', in: 'query', schema: { type: 'string', enum: ['1'] }, description: '1 = unseen only' }],
        responses: { 200: { description: 'OK', content: json({ type: 'array', items: ref('Alert') }) }, 401: E401 },
      },
    },
    '/api/v1/alerts/seen': {
      post: {
        tags: ['Alerts'],
        summary: 'Mark alerts as seen',
        description: usageNote,
        security: auth,
        requestBody: { required: true, content: json({ type: 'object', properties: { ids: { type: 'array', items: { type: 'integer' } } } }, { ids: [5, 6] }) },
        responses: { 200: { description: 'OK', content: json(ref('Ok')) }, 400: err('Bad body', 'ids required'), 401: E401 },
      },
    },
    '/api/v1/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'Table B: API consumption per user',
        security: auth,
        responses: {
          200: {
            description: 'OK',
            content: json({}, [
              { id: 1, name: 'John', email: 'john@john.com', role: 'user', createdAt: '2026-11-01T00:00:00.000Z', totalRequests: 143, exceeded: true },
            ]),
          },
          401: E401,
          403: E403,
        },
      },
    },
    '/api/v1/admin/endpoints': {
      get: {
        tags: ['Admin'],
        summary: 'Table A: requests served per endpoint',
        security: auth,
        responses: {
          200: {
            description: 'OK',
            content: json({}, [
              { method: 'GET', endpoint: '/api/v1/rules', totalRequests: 145 },
              { method: 'POST', endpoint: '/api/v1/ai/parse-rule', totalRequests: 79 },
            ]),
          },
          401: E401,
          403: E403,
        },
      },
    },
    '/api/v1/health': {
      get: { tags: ['Usage'], summary: 'Liveness check (not counted)', responses: { 200: { description: 'OK', content: json({}, { ok: true }) } } },
    },
  },
};
