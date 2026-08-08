import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';
import { getMaintenanceSuggestions } from './maintenance.service';

const router = Router();
router.use(authenticate, adminOnly);

/**
 * GET /api/v1/maintenance/suggestions
 *
 * Returns ProductVariants flagged as maintenance risks based on
 * 90-day damage history. Sorted HIGH risk first, then by damage rate desc.
 *
 * Implements Bonus Idea: "Predictive Maintenance Suggestions"
 * Algorithm: rule-based risk scoring (deterministic, no external dependency).
 * Optional Layer 2: Anthropic Claude narrative if ANTHROPIC_API_KEY is set.
 */
router.get('/suggestions', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const suggestions = await getMaintenanceSuggestions();
    res.json({ data: suggestions });
  } catch (e) {
    next(e);
  }
});

export default router;
