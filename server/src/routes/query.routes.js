import { Router } from 'express';
import { z } from 'zod';
import { queryDocuments, compareDocs } from '../controllers/query.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { queryLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

const querySchema = z.object({
  question: z.string().min(3, 'Question must be at least 3 characters').max(1000),
  filters: z
    .object({
      documentId: z.string().optional(),
      docType: z.string().optional(),
    })
    .optional(),
});

const documentIdSchema = z
  .string()
  .min(1, 'Invalid document ID')
  .max(64, 'Invalid document ID')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid document ID');

const compareSchema = z
  .object({
    docIdA: z.string().optional(),
    docIdB: z.string().optional(),
    documentIds: z.array(z.string()).optional(),
    topic: z.string().min(3, 'Topic must be at least 3 characters').max(500),
  })
  .transform((value) => {
    const fromArray = (value.documentIds || []).filter(Boolean);
    return {
      docIdA: value.docIdA || fromArray[0] || '',
      docIdB: value.docIdB || fromArray[1] || '',
      topic: value.topic,
    };
  })
  .pipe(
    z.object({
      docIdA: documentIdSchema,
      docIdB: documentIdSchema,
      topic: z.string().min(3).max(500),
    })
  )
  .refine((value) => value.docIdA !== value.docIdB, {
    message: 'Choose two different documents',
    path: ['docIdB'],
  });

router.use(protect);

router.post('/', queryLimiter, validate(querySchema), queryDocuments);
router.post('/compare', queryLimiter, validate(compareSchema), compareDocs);

export default router;
