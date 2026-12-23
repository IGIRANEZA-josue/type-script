import request from "supertest";
import bcrypt from "bcrypt";
import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { app } from "../src/index";
import User from "../src/models/User";
import Blog from "../src/models/Blog";

let users: Array<{ _id: string; name: string; email: string; passwordHash: string }>;
let blogs: Array<any>;

beforeAll(() => {
  process.env["JWT_SECRET"] = "testsprite-test-secret";
});

beforeEach(() => {
  users = [];
  blogs = [];
  jest.restoreAllMocks();

  jest.spyOn(User, "create").mockImplementation(async (data: any) => {
    const user = {
      _id: `user-${users.length + 1}`,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
    };
    users.push(user);
    return user as any;
  });

  jest.spyOn(User, "findOne").mockImplementation((query: any) =>
    Promise.resolve((users.find((user) => user.email === query.email) as any) ?? null) as any
  );

  jest.spyOn(Blog, "create").mockImplementation(async (data: any) => {
    const blog: any = {
      _id: `64${String(blogs.length + 1).padStart(22, "0")}`,
      title: data.title,
      content: data.content,
      imageUrl: data.imageUrl,
      author: {
        toString: () => data.author,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      save: jest.fn(async function (this: any) {
        return this;
      }),
    };
    blogs.push(blog);
    return blog;
  });

  jest.spyOn(Blog, "find").mockImplementation(() => {
    const chain: any = {
      populate: () => chain,
      sort: async () => blogs,
      then: (resolve: any, reject: any) =>
        Promise.resolve(blogs).then(resolve, reject),
    };
    return chain;
  });

  jest.spyOn(Blog, "findById").mockImplementation((id: any) => {
    const blog = blogs.find((item) => item._id === id);
    if (!blog) return null as any;
    (blog as any).populate = async () => blog;
    return blog as any;
  });

  jest.spyOn(Blog, "findByIdAndDelete").mockImplementation((id: any) => {
    const index = blogs.findIndex((item) => item._id === id);
    if (index >= 0) blogs.splice(index, 1);
    return Promise.resolve(null) as any;
  });
});

async function register(email: string, name = "Test User") {
  const passwordHash = await bcrypt.hash("password123", 4);
  const existing = users.find((user) => user.email === email);
  if (!existing) {
    users.push({
      _id: `user-${users.length + 1}`,
      name,
      email,
      passwordHash,
    });
  }

  const login = await request(app).post("/api/auth/login").send({
    email,
    password: "password123",
  });
  expect(login.status).toBe(200);
  return login.body.token as string;
}

describe("Authentication API", () => {
  test("register creates a user and returns a JWT", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "password123",
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.email).toBe("jane@example.com");
  });

  test("register rejects missing fields", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "missing@example.com",
    });

    expect(response.status).toBe(400);
  });

  test("login accepts valid credentials", async () => {
    await register("login@example.com");

    const response = await request(app).post("/api/auth/login").send({
      email: "login@example.com",
      password: "password123",
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
  });

  test("login rejects invalid credentials", async () => {
    await register("wrong@example.com");

    const response = await request(app).post("/api/auth/login").send({
      email: "wrong@example.com",
      password: "incorrect",
    });

    expect(response.status).toBe(401);
  });
});

describe("Blog API", () => {
  test("create rejects requests without authentication", async () => {
    const response = await request(app).post("/api/blogs").field("title", "Test").field("content", "Content");

    expect(response.status).toBe(401);
  });

  test("create, list, and get a blog", async () => {
    const token = await register("author@example.com");

    const created = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Test Blog")
      .field("content", "Test content");

    expect(created.status).toBe(201);
    const blogId = created.body.blog._id as string;

    const listed = await request(app).get("/api/blogs");
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);

    const fetched = await request(app).get(`/api/blogs/${blogId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.title).toBe("Test Blog");
  });

  test("update changes an owned blog", async () => {
    const token = await register("owner@example.com");
    const created = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Before")
      .field("content", "Before content");

    const updated = await request(app)
      .put(`/api/blogs/${created.body.blog._id}`)
      .set("Authorization", `Bearer ${token}`)
      .field("title", "After")
      .field("content", "After content");

    expect(updated.status).toBe(200);
    expect(updated.body.title).toBe("After");
  });

  test("update forbids a different user", async () => {
    const ownerToken = await register("owner2@example.com");
    const otherToken = await register("other@example.com");
    const created = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("title", "Owned")
      .field("content", "Owner content");

    const updated = await request(app)
      .put(`/api/blogs/${created.body.blog._id}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .field("title", "Unauthorized");

    expect(updated.status).toBe(403);
  });

  test("delete removes an owned blog", async () => {
    const token = await register("delete@example.com");
    const created = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Delete Me")
      .field("content", "Delete content");

    const deleted = await request(app)
      .delete(`/api/blogs/${created.body.blog._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(deleted.status).toBe(200);
  });

  test("get returns 404 for an unknown blog", async () => {
    const response = await request(app).get("/api/blogs/unknown");

    expect(response.status).toBe(404);
  });
});
