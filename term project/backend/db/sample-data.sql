-- Optional demo rows for screenshots. Safe to re-run.
INSERT INTO watch_rules (user_id, input_text, variant_id, condition, threshold_cents)
SELECT u.id, v.input_text, v.variant_id, v.condition, v.threshold_cents
FROM users u,
     (VALUES
       ('tell me when the black one in size 10 drops under $80', 'v1', 'price_below', 8000),
       ('let me know when black size 11 is back', 'v2', 'back_in_stock', NULL),
       ('alert me on any price drop for the white one', 'v3', 'any_price_drop', NULL)
     ) AS v(input_text, variant_id, condition, threshold_cents)
WHERE u.email = 'john@john.com'
  AND NOT EXISTS (SELECT 1 FROM watch_rules w WHERE w.user_id = u.id AND w.input_text = v.input_text);
