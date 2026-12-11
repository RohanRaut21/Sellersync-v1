import express from 'express';
import { 
  getProducts, 
  getProductById, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  bulkDeleteProducts,
  bulkImportProducts,
  exportProductsCSV,
  getCriticalAlerts
} from '../controllers/productController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(optionalAuth);

// Specific routes (MUST precede /:id)
router.get('/export', exportProductsCSV);
router.get('/alerts', getCriticalAlerts);
router.post('/bulk-import', bulkImportProducts);
router.post('/bulk-delete', bulkDeleteProducts);

// Standard CRUD
router.get('/', getProducts);
router.post('/', createProduct);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

export default router;
