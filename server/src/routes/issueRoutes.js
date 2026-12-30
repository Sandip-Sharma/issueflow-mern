import { Router } from 'express';
import {
  addComment,
  createIssue,
  deleteIssue,
  getIssueById,
  getStats,
  listIssues,
  updateIssue,
} from '../controllers/issueController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listIssues);
router.get('/stats', getStats);
router.get('/:id', getIssueById);
router.post('/', createIssue);
router.patch('/:id', updateIssue);
router.post('/:id/comments', addComment);
router.delete('/:id', deleteIssue);

export default router;
