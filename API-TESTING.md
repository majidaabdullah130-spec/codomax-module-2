# API Testing Guide

Start the server with:

```bash
npm install
npm start
```

Base URL: `http://localhost:3000`

## 1. Health check
GET `/api/health`

## 2. Register
POST `/api/auth/register`

JSON:
```json
{
  "name": "Hanie",
  "email": "hanie@example.com",
  "password": "123456"
}
```

## 3. Login
POST `/api/auth/login`

JSON:
```json
{
  "email": "hanie@example.com",
  "password": "123456"
}
```

Copy the returned `token`.

## 4. Get blogs
GET `/api/blogs`

## 5. Create blog
POST `/api/blogs`

Header:
`Authorization: Bearer YOUR_TOKEN`

JSON:
```json
{
  "title": "My First InkSpace Blog",
  "category": "Programming",
  "content": "This is my first blog created through the REST API."
}
```

You can test these endpoints with Postman, Thunder Client, or the browser for GET requests.
