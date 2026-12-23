import type { Response } from "express";
import mongoose from "mongoose";
import Blog from "../models/Blog";
import type { AuthRequest } from "../middleware/auth";

export async function createBlog(req: AuthRequest, res: Response) {
  try {
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    const blog = await Blog.create({
      title: req.body.title,
      content: req.body.content,
      ...(imageUrl !== undefined && { imageUrl }),
      ...(req.userId !== undefined && { author: req.userId }),
    });
    return res.status(201).json({ blog });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create blog" });
  }
}

//list of Blogs

export async function listBlogs(req: AuthRequest, res: Response) {
  try {
    const blogs = await Blog.find()
      .populate("author", "name email")
      .sort({ createdAt: -1 });
    return res.json(blogs);
  } catch (error) {
    return res.status(500).json({ message: "Failed to list blogs" });
  }
}

// get blog by id
export async function getBlog(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params as { id: string };
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Not Found" });
    }
    const blog = await Blog.findById(id).populate("author", "name email");
    if (!blog) return res.status(404).json({ message: "Not Found" });
    return res.json(blog);
  } catch (error) {
    return res.status(500).json({ message: "Failed to get blog" });
  }
}

//update Blog
export async function updateBlog(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params as { id: string };

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: "Not Found" });
    if (blog.author.toString() !== req.userId)
      return res.status(403).json({ message: "Not allowed to Update" });
    if (req.body.title) blog.title = req.body.title;
    if (req.body.content) blog.content = req.body.content;

    if (req.file) {
      blog.imageUrl = `/uploads/${req.file.filename}`;
    }
    await blog.save();
    return res.json(blog);
  } catch (error) {
    return res.status(500).json({ message: "Failed to get blog" });
  }
}

// delete Blog
export async function deleteBlog(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params as { id: string };
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Not Found" });
    }

    const blog = await Blog.findById(id);

    if (!blog) {
      return res.status(404).json({
        message: "Not Found",
      });
    }

    if (blog.author.toString() !== req.userId) {
      return res.status(403).json({
        message: "Not aloowed to delete",
      });
    }

    await Blog.deleteOne(blog);

    return res.json({
      message: "Blog deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete blog",
    });
  }
}
