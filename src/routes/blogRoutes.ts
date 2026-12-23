import { Router } from "express";
import {
  createBlog,
  listBlogs,
  getBlog,
  updateBlog,
  deleteBlog,
} from "../controllers/blogControllers";
import { requireAuth } from "../middleware/auth";
import upload from "../utils/uploader";
import {
  validateNewBlog,
  validateUpdateBlog,
} from "../middleware/blogMiddlleware";

const router = Router();

/**
 * @openapi
 * /api/blogs:
 *   get:
 *     summary: List all blogs
 *     tags: [Blogs]
 *     responses:
 *       200:
 *         description: Blogs retrieved successfully
 *       500:
 *         description: Failed to list blogs
 */
router.get("/", listBlogs);

/**
 * @openapi
 * /api/blogs/{id}:
 *   get:
 *     summary: Get a blog by ID
 *     tags: [Blogs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Blog not found
 */
router.get("/:id", getBlog);

/**
 * @openapi
 * /api/blogs:
 *   post:
 *     summary: Create a new blog
 *     tags: [Blogs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Blog created successfully
 *       401:
 *         description: Unauthorized
 *       400:
 *         description: Bad Request
 */
router.post(
  "/",
  validateNewBlog,
  requireAuth,
  upload.single("image"),
  createBlog,
);

/**
 * @openapi
 * /api/blogs/{id}:
 *   put:
 *     summary: Update an existing blog(auth required)
 *     tags: [Blogs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated blog title
 *               content:
 *                 type: string
 *                 example: Updated blog content
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Blog updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.put(
  "/:id",
  validateUpdateBlog,
  requireAuth,
  upload.single("image"),
  updateBlog,
);

/**
 * @openapi
 * /api/blogs/{id}:
 *   delete:
 *     summary: Delete a blog
 *     tags: [Blogs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: Blog deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Blog not found
 *       500:
 *         description: Failed to delete blog
 */
router.delete("/:id", requireAuth, deleteBlog);

export default router;
