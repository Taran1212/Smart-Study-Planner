# Smart Study Planner

A clean MERN stack study planner with JWT authentication, AI-assisted topic prioritization, fallback heuristics, recovery mode, and date-wise study plans.

## Stack

- React with hooks
- Node.js and Express
- MongoDB with Mongoose
- JWT authentication

## Project Structure

```text
smart-study-planner/
  client/
  server/
```

## Backend Setup

1. Copy `server/.env.example` to `server/.env`
2. Set `MONGODB_URI`, `JWT_SECRET`, and optionally `GEMINI_API_KEY`
3. Install dependencies:

```bash
npm.cmd --prefix server install
```

4. Start the backend:

```bash
npm.cmd --prefix server run dev
```

## Frontend Setup

1. Copy `client/.env.example` to `client/.env`
2. Update `VITE_API_URL` if needed
3. Install dependencies:

```bash
npm.cmd --prefix client install
```

4. Start the frontend:

```bash
npm.cmd --prefix client run dev
```

## Core API Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/subjects`
- `GET /api/subjects`
- `DELETE /api/subjects/:id`
- `POST /api/topics`
- `GET /api/topics/:subjectId`
- `POST /api/schedule`
- `GET /api/tasks`
- `PATCH /api/tasks/:id`

## Example API Responses

### Signup Response

```json
{
  "message": "Signup successful",
  "token": "jwt-token",
  "user": {
    "id": "6626a26d8c0ce85cebbaf123",
    "name": "Taran",
    "email": "taran@example.com"
  }
}
```

### Create Subject Response

```json
{
  "_id": "6626a42f8c0ce85cebbaf456",
  "name": "Operating Systems",
  "examDate": "2026-05-20T00:00:00.000Z",
  "dailyStudyHours": 2,
  "user": "6626a26d8c0ce85cebbaf123",
  "createdAt": "2026-04-22T14:45:00.000Z",
  "updatedAt": "2026-04-22T14:45:00.000Z"
}
```

### Add Topics Response

```json
{
  "message": "Topics added successfully",
  "count": 4,
  "topics": [
    {
      "_id": "6626a5178c0ce85cebbaf500",
      "name": "System Calls",
      "subject": "6626a42f8c0ce85cebbaf456",
      "completed": false,
      "priorityScore": 8,
      "estimatedTime": 60
    }
  ],
  "metadata": [
    {
      "topic": "System Calls",
      "importance": 3,
      "complexity": 2,
      "dependencyLevel": 3,
      "priorityScore": 8,
      "estimatedTime": 60,
      "source": "gemini"
    }
  ]
}
```

### Generate Schedule Response

```json
{
  "message": "Schedule generated successfully",
  "tasks": [
    {
      "_id": "6626a6f18c0ce85cebbaf600",
      "subject": {
        "_id": "6626a42f8c0ce85cebbaf456",
        "name": "Operating Systems",
        "examDate": "2026-05-20T00:00:00.000Z",
        "dailyStudyHours": 2
      },
      "topic": "Deadlocks",
      "date": "2026-04-23T00:00:00.000Z",
      "status": "pending"
    }
  ],
  "summary": [
    {
      "subjectId": "6626a42f8c0ce85cebbaf456",
      "subjectName": "Operating Systems",
      "recoveryMode": false,
      "skippedTopics": 0,
      "scheduledTopics": 4,
      "totalRequiredTime": 240,
      "totalAvailableTime": 3360,
      "totalDays": 28,
      "dailyMinutes": 120
    }
  ]
}
```

## Scheduling Logic

- Subjects store their own `dailyStudyHours`
- Topics are split, trimmed, deduplicated, then enriched with Gemini metadata when available
- If Gemini fails or returns invalid data, heuristic rules safely assign importance, complexity, and dependency
- `priorityScore = importance + complexity + dependencyLevel`
- `estimatedTime` is derived from complexity: 30, 60, or 90 minutes
- Topics are sorted by descending priority
- If required time exceeds available time, recovery mode keeps only high-priority topics
- Tasks are generated day by day until the exam date

## Notes

- Existing generated tasks are replaced when a new schedule is created
- Task completion can be updated from the frontend or API
