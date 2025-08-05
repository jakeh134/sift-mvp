# Twelve Labs API Reference

**Source:** [Twelve Labs API Documentation](https://docs.twelvelabs.io/v1.3/api-reference)  
**Version:** v1.3  
**Last Updated:** December 2024

## Overview

The TwelveLabs Video Understanding API provides RESTful endpoints for extracting information from videos and making it available to applications. The API returns responses in JSON format and is compatible with most programming languages.

## API Structure

### Base Configuration
- **Base URL:** `https://api.twelvelabs.io`
- **Version:** `v1.3`
- **Format:** `{Method} {BaseURL}/{version}/{resource}/{path_parameters}?{query_parameters}`

### HTTP Methods
- **GET:** Reads data
- **POST:** Creates a new object or performs an action
- **PUT:** Updates an object  
- **DELETE:** Deletes an object

*Note: `POST` and `PUT` methods require a request body with additional parameters.*

### Request Structure Example
```http
{Method} https://api.twelvelabs.io/v1.3/{resource}/{path_parameters}?{query_parameters}
Content-Type: application/json
x-api-key: <YOUR_API_KEY>
```

## Authentication

All API requests require authentication using an API key passed in the request header.

### Getting an API Key
1. Sign up for a free account at [Twelve Labs](https://docs.twelvelabs.io)
2. Go to the API Key page
3. Copy your API key

### Authentication Header
```http
x-api-key: <YOUR_API_KEY>
```

### Example Request (Python)
```python
import requests

# API configuration
API_URL = "https://api.twelvelabs.io/v1.3"
INDEXES_URL = f"{API_URL}/indexes"

# Authentication headers
headers = {
    "x-api-key": "<YOUR_API_KEY>"
}

# Example: Create an index
data = {
    "models": [
        {
            "model_name": "marengo2.7",
            "model_options": ["visual", "audio"]
        }
    ],
    "index_name": "<YOUR_INDEX_NAME>"
}

response = requests.post(INDEXES_URL, headers=headers, json=data)
print(f"Status code: {response.status_code}")
if response.status_code == 201:
    print(response.json())
else:
    print("Error:", response.json())
```

## HTTP Status Codes

### Success Codes
- **200 OK:** Request was successful
- **201 Created:** Request was successful and a new resource was created

### Client Error Codes
- **400 Bad Request:** API service cannot process the request
- **401 Unauthorized:** Invalid API key (keys expire every two months)
- **404 Not Found:** Requested resource was not found
- **429 Too Many Requests:** Rate limit exceeded

## Error Handling

Errors in the `4xx` range return the following response structure:

```json
{
  "code": "error_code_string",
  "message": "Human-readable error description",
  "docs_url": "https://docs.twelvelabs.io/v1.3/api-reference/error-codes"
}
```

### Response Headers
All responses include an `X-Api-Version` header indicating the API version used for the operation.

## Common Workflows

### 1. Search Workflow
**Purpose:** Search through video content to find specific moments, scenes, or information.

**Steps:**
1. Create an index (enable Marengo video understanding model)
2. Upload videos and monitor processing
3. Perform search requests using text or images as queries

**Features:**
- Search scope is per individual index
- Results support pagination, filtering, sorting, and grouping

### 2. Video Analysis Workflow  
**Purpose:** Analyze videos and generate text based on their content.

**Steps:**
1. Create an index (enable Pegasus video understanding model)
2. Upload videos and monitor processing
3. Generate analysis content:
   - Titles, topics, and hashtags
   - Summaries, chapters, and highlights
   - Open-ended analysis

### 3. Text/Image/Audio Embeddings
**Purpose:** Create embeddings for text, images, and audio.

**Steps:**
1. Create embeddings directly (synchronous process)

### 4. Video Embeddings
**Purpose:** Create embeddings for video content.

**Steps:**
1. Upload video and monitor processing
2. Retrieve embeddings (synchronous process)

## Important Notes

- **Asynchronous Processing:** All workflows involving video uploads require asynchronous processing
- **Processing Monitoring:** Wait for video processing to complete before proceeding with subsequent steps
- **SDK Support:** Python and Node.js SDKs available (v1.0.0 pre-release)
- **API Key Security:** API keys automatically expire every two months for security

---

## Index Management

Indexes are the basic unit for organizing and storing video data, consisting of video embeddings and metadata. They facilitate information retrieval and processing.

### Index Object Structure

An `index` object contains the following fields:

```json
{
  "_id": "62d85fe7340fa665f1fda5dd",
  "index_name": "my-project-index",
  "models": [
    {
      "model_name": "marengo2.7",
      "model_options": ["visual", "audio"],
      "addons": ["thumbnail"]
    }
  ],
  "created_at": "2024-01-09T11:11:20.463Z",
  "updated_at": "2024-01-09T11:17:15.296Z",
  "expires_at": "2024-04-08T11:11:20.463Z",
  "video_count": 5,
  "total_duration": 1363.76,
  "addons": ["thumbnail"]
}
```

**Field Descriptions:**
- `_id`: Unique identifier (assigned by API)
- `index_name`: Human-readable name for the index
- `models`: Array of enabled video understanding models and options
- `created_at`/`updated_at`/`expires_at`: RFC 3339 timestamps
- `video_count`: Number of videos in the index
- `total_duration`: Total duration in seconds
- `addons`: List of enabled add-ons

### Create an Index

**Endpoint:** `POST /v1.3/indexes`

```bash
curl -X POST https://api.twelvelabs.io/v1.3/indexes \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "index_name": "myIndex",
    "models": [
      {
        "model_name": "marengo2.7",
        "model_options": ["visual", "audio"]
      },
      {
        "model_name": "pegasus1.2",
        "model_options": ["visual", "audio"]
      }
    ],
    "addons": ["thumbnail"]
  }'
```

**Parameters:**
- `index_name` (required): Descriptive name for your index
- `models` (required): Array of video understanding models to enable
  - `model_name`: "marengo2.7" or "pegasus1.2"  
  - `model_options`: Array of ["visual", "audio"]
- `addons` (optional): Array of add-ons (e.g., "thumbnail")

**Response:**
```json
{
  "_id": "62d85fe7340fa665f1fda5dd"
}
```

**Notes:**
- Add-ons can only be enabled with Marengo model
- Add-ons cannot be disabled once index is created

### List Indexes

**Endpoint:** `GET /v1.3/indexes`

```bash
curl -G https://api.twelvelabs.io/v1.3/indexes \
  -H "x-api-key: <YOUR_API_KEY>" \
  -d index_name=myIndex \
  -d model_family=marengo \
  -d page=1 \
  -d page_limit=10
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `page_limit` (optional): Items per page (default: 10, max: 50)
- `sort_by` (optional): "created_at" or "updated_at" (default: "created_at")
- `sort_option` (optional): "asc" or "desc" (default: "desc")
- `index_name` (optional): Filter by index name
- `model_options` (optional): Filter by model options (comma-separated)
- `model_family` (optional): Filter by "marengo" or "pegasus"
- `created_at` (optional): Filter by creation date (RFC 3339)
- `updated_at` (optional): Filter by update date (RFC 3339)

**Response:**
```json
{
  "data": [
    {
      "_id": "62d85fe7340fa665f1fda5dd",
      "index_name": "index-01",
      "models": [...],
      "created_at": "2024-01-09T11:11:20.463Z",
      "video_count": 2,
      "total_duration": 1363.76
    }
  ],
  "page_info": {
    "limit_per_page": 10,
    "page": 1,
    "total_page": 1,
    "total_results": 2
  }
}
```

### Retrieve an Index

**Endpoint:** `GET /v1.3/indexes/:index-id`

```bash
curl https://api.twelvelabs.io/v1.3/indexes/6298d673f1090f1100476d4c \
  -H "x-api-key: <YOUR_API_KEY>"
```

**Response:** Returns the complete index object with all fields.

### Update an Index

**Endpoint:** `PUT /v1.3/indexes/:index-id`

Updates an existing index configuration.

### Delete an Index  

**Endpoint:** `DELETE /v1.3/indexes/:index-id`

Permanently deletes an index and all associated video data.

**Important Notes:**
- **Free Plan:** Indexes expire after 90 days
- **Developer Plan:** Unlimited index retention (`expires_at` is null)
- Indexes are sorted by creation date (oldest first)
- All endpoints require `x-api-key` header for authentication

---

## Video Upload Tasks

Video indexing tasks represent requests to upload and index videos. The platform processes videos asynchronously and provides status tracking throughout the workflow.

### Task Object Structure

A `task` object contains the following fields:

```json
{
  "_id": "62a1ec6d9ea24f052b971a0f",
  "created_at": "2022-06-09T04:50:00.879Z",
  "estimated_time": "2022-06-09T05:00:00.000Z",
  "index_id": "6298d673f1090f1100476d4c",
  "video_id": "62a1ec6d9ea24f052b971a0f",
  "system_metadata": {
    "duration": 531.998133,
    "filename": "video.mp4",
    "height": 480,
    "width": 854
  },
  "status": "ready",
  "hls": {
    "video_url": "https://project.twelvelabs.io/...",
    "thumbnail_urls": ["https://project.twelvelabs.io/..."],
    "status": "ready",
    "updated_at": "2022-06-09T04:55:57.256Z"
  },
  "updated_at": "2022-06-09T04:55:57.256Z"
}
```

**Field Descriptions:**
- `_id`: Unique task identifier (assigned by API)
- `created_at`/`updated_at`: RFC 3339 timestamps
- `estimated_time`: Estimated completion time
- `index_id`: Target index for the video
- `video_id`: Unique identifier of the uploaded video
- `system_metadata`: Auto-generated video metadata (duration, dimensions, filename)
- `status`: Current processing status (see below)
- `hls`: Video streaming details (only when `enable_video_stream` is true)

### Task Status Values

The `status` field indicates the current processing stage:

- **`validating`**: Video uploaded, checking requirements
- **`pending`**: Spawning worker server 
- **`queued`**: Worker assigned, preparing to index
- **`indexing`**: Creating video embeddings
- **`ready`**: Video fully processed and searchable
- **`failed`**: Error occurred during processing

### Create Video Indexing Task

**Endpoint:** `POST /v1.3/tasks`

#### Upload from Local File
```bash
curl -X POST https://api.twelvelabs.io/v1.3/tasks \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: multipart/form-data" \
  -F index_id="6298d673f1090f1100476d4c" \
  -F video_file=@/path/to/video.mp4 \
  -F enable_video_stream=true \
  -F 'user_metadata={"category":"demo","priority":1}'
```

#### Upload from URL
```bash
curl -X POST https://api.twelvelabs.io/v1.3/tasks \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "index_id": "6298d673f1090f1100476d4c",
    "video_url": "https://example.com/video.mp4",
    "enable_video_stream": true,
    "user_metadata": {
      "category": "demo",
      "priority": 1
    }
  }'
```

**Parameters:**
- `index_id` (required): Target index ID
- `video_file` (optional): Local video file upload
- `video_url` (optional): Publicly accessible video URL
- `enable_video_stream` (optional): Store video for HLS streaming (default: true)
- `user_metadata` (optional): Custom metadata (string keys, string/int/float/boolean values)

**Response:**
```json
{
  "_id": "62a1ec6d9ea24f052b971a0f",
  "video_id": "62a1ec6d9ea24f052b971a0f"
}
```

### Video Requirements

**Resolution:** 360x360 to 3840x2160  
**Aspect Ratios:** 1:1, 4:3, 4:5, 5:4, 16:9, 9:16, 17:9  
**Duration:**
- **Marengo:** 4 seconds to 2 hours (7,200s)
- **Pegasus:** 4 seconds to 60 minutes (3,600s)

**File Size:** Maximum 2 GB  
**Formats:** FFmpeg-supported video and audio formats

**Important Notes:**
- URLs must point to raw video files, not web pages
- Platform does not support third-party hosting sites requiring additional steps
- This endpoint is rate-limited

### List Video Indexing Tasks

**Endpoint:** `GET /v1.3/tasks`

```bash
curl https://api.twelvelabs.io/v1.3/tasks \
  -H "x-api-key: <YOUR_API_KEY>" \
  -G \
  -d page=1 \
  -d page_limit=10 \
  -d sort_by=created_at \
  -d sort_option=desc \
  -d status=ready \
  -d index_id=6298d673f1090f1100476d4c
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `page_limit` (optional): Items per page (default: 10, max: 50)
- `sort_by` (optional): "created_at" or "updated_at" (default: "created_at")
- `sort_option` (optional): "asc" or "desc" (default: "desc")
- `index_id` (optional): Filter by index
- `status` (optional): Filter by status (multiple values supported)
- `filename` (optional): Filter by filename
- `duration` (optional): Filter by duration (seconds)
- `width`/`height` (optional): Filter by video dimensions
- `created_at`/`updated_at` (optional): Filter by RFC 3339 timestamps

**Response:**
```json
{
  "data": [
    {
      "_id": "62a17bf847f5678267ec10cc",
      "created_at": "2022-06-09T04:50:00.879Z",
      "updated_at": "2022-06-09T04:55:57.256Z",
      "status": "ready",
      "index_id": "62a0906d47f5678267ec10a6",
      "metadata": {
        "duration": 531.998133,
        "filename": "01.mp4",
        "height": 400,
        "width": 854
      }
    }
  ],
  "page_info": {
    "limit_per_page": 10,
    "page": 1,
    "total_page": 1,
    "total_results": 2
  }
}
```

### Retrieve Video Indexing Task

**Endpoint:** `GET /v1.3/tasks/:task-id`

```bash
curl https://api.twelvelabs.io/v1.3/tasks/62a1ec6d9ea24f052b971a0f \
  -H "x-api-key: <YOUR_API_KEY>"
```

**Response:** Returns the complete task object with all fields.

### Delete Video Indexing Task

**Endpoint:** `DELETE /v1.3/tasks/:task-id`

Removes a video indexing task and associated video data.

### Cloud-to-Cloud Integrations

**Create Integration:** `POST /v1.3/tasks/external-providers/:provider-id`  
**Get Status:** `GET /v1.3/tasks/external-providers/:provider-id/status`  
**Get Logs:** `GET /v1.3/tasks/external-providers/:provider-id/logs`

Supports direct imports from cloud storage providers and video platforms.

### Webhooks Support

Set up webhooks to receive real-time notifications about task status changes. Useful for monitoring upload progress and handling completion events.

**Important Notes:**
- **Asynchronous Processing:** All video uploads are processed asynchronously
- **Status Monitoring:** Poll the retrieve endpoint or use webhooks for status updates
- **Multiple Statuses:** Filter by multiple statuses using multiple `status` parameters
- **Streaming:** HLS video streaming available when `enable_video_stream` is enabled

---

## Video Management

Once videos are uploaded and indexed, use these endpoints to manage and retrieve information from your video collection.

### Video Object Structure

A `video` object contains the following fields:

```json
{
  "_id": "61e17be5777e6caec646fa07",
  "created_at": "2022-01-14T13:34:29Z",
  "updated_at": "2022-01-14T13:34:29Z",
  "indexed_at": "2022-01-14T14:05:55Z",
  "system_metadata": {
    "duration": 3747.841667,
    "filename": "example.mp4",
    "fps": 29.97002997002997,
    "height": 360,
    "width": 482,
    "model_names": ["marengo2.7"],
    "size": 87564432,
    "video_title": "Example Video"
  },
  "user_metadata": {
    "category": "recentlyAdded",
    "batchNumber": 5,
    "rating": 9.3,
    "needsReview": false
  },
  "hls": {
    "video_url": "https://project.twelvelabs.io/...",
    "thumbnail_urls": ["https://project.twelvelabs.io/..."],
    "status": "ready",
    "updated_at": "2022-01-14T14:05:55Z"
  }
}
```

**Field Descriptions:**
- `_id`: Unique video identifier (different from task ID)
- `created_at`: When the indexing task was created (RFC 3339)
- `indexed_at`: When video finished indexing (RFC 3339)
- `updated_at`: Last update time (RFC 3339)
- `system_metadata`: Auto-generated video properties
- `user_metadata`: Custom metadata you've added
- `hls`: Streaming details (when `enable_video_stream` was true)

### List Videos

**Endpoint:** `GET /v1.3/indexes/:index-id/videos`

```bash
curl -G https://api.twelvelabs.io/v1.3/indexes/6298d673f1090f1100476d4c/videos \
  -H "x-api-key: <YOUR_API_KEY>" \
  -d page=1 \
  -d page_limit=10 \
  -d sort_by=created_at \
  -d sort_option=desc \
  -d filename=example.mp4 \
  -d duration=10 \
  -d fps=25 \
  -d width=1920 \
  -d height=1080 \
  -d size=1048576 \
  --data-urlencode created_at=2024-08-16T16:53:59Z \
  --data-urlencode updated_at=2024-08-16T16:53:59Z \
  -d category=recentlyAdded \
  -d batchNumber=5 \
  -d rating=9.3 \
  -d needsReview=true
```

**Path Parameters:**
- `index-id` (required): Index identifier to list videos from

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `page_limit` (optional): Items per page (default: 10, max: 50)
- `sort_by` (optional): "created_at" or "updated_at" (default: "created_at")
- `sort_option` (optional): "asc" or "desc" (default: "desc")

**System Metadata Filters:**
- `filename` (optional): Filter by filename
- `duration` (optional): Filter by duration (seconds)
- `fps` (optional): Filter by frames per second
- `width`/`height` (optional): Filter by video dimensions
- `size` (optional): Filter by file size (bytes)
- `created_at`/`updated_at` (optional): Filter by RFC 3339 timestamps

**User Metadata Filters:**
- Filter by any custom metadata field you've added
- Supports string, integer, float, and boolean values
- Examples: `?category=recentlyAdded`, `?batchNumber=5`, `?rating=9.3`, `?needsReview=true`

**Response:**
```json
{
  "data": [
    {
      "_id": "62a17bf847f5678267ec10cc",
      "created_at": "2022-06-09T04:50:00.879Z",
      "updated_at": "2022-06-09T04:55:57.256Z",
      "index_id": "62a0906d47f5678267ec10a6",
      "metadata": {
        "duration": 531.998133,
        "filename": "01.mp4",
        "height": 400,
        "width": 854
      },
      "status": "ready"
    }
  ],
  "page_info": {
    "limit_per_page": 10,
    "page": 1,
    "total_page": 1,
    "total_results": 2
  }
}
```

### Retrieve Video Information

**Endpoint:** `GET /v1.3/indexes/:index-id/videos/:video-id`

```bash
curl -G https://api.twelvelabs.io/v1.3/indexes/6298d673f1090f1100476d4c/videos/61e17be5777e6caec646fa07 \
  -H "x-api-key: <YOUR_API_KEY>" \
  -d transcription=true \
  -d embedding_option=visual-text \
  -d embedding_option=audio
```

**Path Parameters:**
- `index-id` (required): Index identifier
- `video-id` (required): Video identifier

**Query Parameters:**
- `transcription` (optional): Include spoken word transcription (boolean)
- `embedding_option` (optional): Types of embeddings to retrieve
  - `visual-text`: Visual embeddings optimized for text search
  - `audio`: Audio embeddings
  - Multiple values supported (requires Marengo 2.7+)

**Response:** Returns complete video object with optional embeddings and transcription data.

**Transcription Format:**
```json
{
  "transcription": [
    {
      "start": 12.5,
      "end": 15.2,
      "value": "Hello, how are you?"
    },
    {
      "start": 16.8,
      "end": 18.9,
      "value": "I'm fine, thank you."
    }
  ]
}
```

### Update Video Information

**Endpoint:** `PUT /v1.3/indexes/:index-id/videos/:video-id`

Updates complete user metadata for a video.

### Partial Update Video Information

**Endpoint:** `PATCH /v1.3/indexes/:index-id/videos/:video-id`

Updates specific user metadata fields without replacing the entire metadata object.

### Delete Video

**Endpoint:** `DELETE /v1.3/indexes/:index-id/videos/:video-id`

Permanently removes a video and its associated data from the index.

**Important Notes:**
- **Video vs Task IDs:** Video IDs are different from task IDs
- **Metadata Requirements:** Custom metadata filtering requires prior metadata addition via PUT/PATCH
- **Embedding Requirements:** Embeddings require Marengo 2.7+ model
- **Transcription:** Spoken word extraction available for indexed videos
- **HLS Streaming:** Available when `enable_video_stream` was enabled during upload
- **Pagination:** Default sorting by creation date (newest first)

### System Metadata Fields

The `system_metadata` object includes:
- `duration`: Video length in seconds
- `filename`: Original filename
- `fps`: Frames per second
- `height`/`width`: Video dimensions in pixels
- `model_names`: Array of models used for indexing
- `size`: File size in bytes
- `video_title`: Extracted or derived title

---

## Any-to-Video Search

Perform semantic searches across your video collection using text queries or image inputs. The platform supports natural language search and visual similarity matching.

### Search Request

**Endpoint:** `POST /v1.3/search`

#### Text-Based Search
```bash
curl -X POST https://api.twelvelabs.io/v1.3/search \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "query_text": "A man walking a dog",
    "index_id": "6298d673f1090f1100476d4c",
    "search_options": ["visual", "audio"],
    "adjust_confidence_level": 0.5,
    "group_by": "clip",
    "sort_option": "score",
    "operator": "or",
    "page_limit": 10,
    "threshold": "low",
    "filter": {
      "duration": {"gte": 300, "lte": 600},
      "category": "demo"
    },
    "include_user_metadata": true
  }'
```

#### Image-Based Search
```bash
curl -X POST https://api.twelvelabs.io/v1.3/search \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: multipart/form-data" \
  -F query_media_type="image" \
  -F query_media_file=@/path/to/image.jpg \
  -F index_id="6298d673f1090f1100476d4c" \
  -F search_options="visual" \
  -F adjust_confidence_level="0.7" \
  -F group_by="video" \
  -F sort_option="score" \
  -F page_limit="5" \
  -F 'filter={"id":["66284191ea717fa66a274832"]}'
```

#### Image from URL
```bash
curl -X POST https://api.twelvelabs.io/v1.3/search \
  -H "x-api-key: <YOUR_API_KEY>" \
  -F query_media_type="image" \
  -F query_media_url="https://example.com/image.jpg" \
  -F index_id="6298d673f1090f1100476d4c" \
  -F search_options="visual"
```

### Query Parameters

**Query Types:**
- `query_text` (optional): Natural language text query
- `query_media_type` (optional): Media type for visual search ("image")
- `query_media_file` (optional): Local image file upload  
- `query_media_url` (optional): Publicly accessible image URL

**Core Parameters:**
- `index_id` (required): Target index identifier
- `search_options` (required): Sources of information ["visual", "audio"]
  - Must be subset of models enabled on the index
  - Can specify multiple options with `operator` parameter

**Search Configuration:**
- `adjust_confidence_level` (optional): Strictness threshold (0-1, default: 0.5)
  - Lower values = more relaxed matching, broader results
- `group_by` (optional): Result grouping ("clip" or "video", default: "clip")
- `threshold` (optional): Confidence filter ("high", "medium", "low", "none", default: "low")
- `sort_option` (optional): Sort order ("score" or "clip_count", default: "score")
- `operator` (optional): Logic for multiple search options ("or" or "and", default: "or")
- `page_limit` (optional): Results per page (max: 50, default: 10)

### Image Requirements

**Formats:** JPEG, PNG  
**Dimensions:** Minimum 64x64 pixels  
**Size:** Maximum 5MB

### Advanced Filtering

Use the `filter` parameter with stringified JSON to filter results:

**System Metadata Filters:**
```json
{
  "id": ["video_id_1", "video_id_2"],
  "duration": {"gte": 300, "lte": 600},
  "width": {"gte": 1280, "lte": 1920},
  "height": 1080,
  "size": {"gte": 1048576, "lte": 5242880},
  "filename": "example.mp4"
}
```

**User Metadata Filters:**
```json
{
  "category": "demo",
  "priority": 5,
  "rating": {"gte": 8.0},
  "needsReview": true
}
```

**Filter Operators:**
- **String:** `=` (exact match)
- **Array:** `=` (any value in array, for `id` field only)
- **Numeric:** `=`, `gte`, `lte` (exact or range)
- **Boolean:** `=` (true/false)

### Search Response

```json
{
  "data": [
    {
      "score": 85.08,
      "start": 238.75,
      "end": 259.62109375,
      "video_id": "639963a1ce36463e0199c8c7",
      "confidence": "high",
      "thumbnail_url": "https://example.com/thumbnail.jpg",
      "transcription": "A woman vlogs about her summer day, sharing her experience",
      "metadata": {
        "duration": 531.998133,
        "filename": "video.mp4"
      }
    }
  ],
  "page_info": {
    "limit_per_page": 10,
    "page": 1,
    "total_page": 5,
    "total_results": 47,
    "page_token": "next_page_token",
    "prev_page_token": "prev_page_token"
  },
  "search_pool": {
    "total_count": 10,
    "total_duration": 8731,
    "index_id": "639961c9e219c90227c371a2"
  }
}
```

**Response Fields:**
- `score`: Relevance score (0-100)
- `start`/`end`: Timestamp range in seconds
- `video_id`: Source video identifier
- `confidence`: Match confidence ("high", "medium", "low")
- `thumbnail_url`: Preview image URL
- `transcription`: Spoken content (if available)
- `metadata`: Video system metadata
- `page_info`: Pagination details
- `search_pool`: Index statistics

### Retrieve Search Page

**Endpoint:** `GET /v1.3/search/:page-token`

```bash
curl https://api.twelvelabs.io/v1.3/search/1234567890 \
  -H "x-api-key: <YOUR_API_KEY>" \
  -G \
  -d include_user_metadata=true
```

**Path Parameters:**
- `page-token` (required): Token from previous search response

**Query Parameters:**
- `include_user_metadata` (optional): Include custom metadata in results

**Important Notes:**
- **No Charge:** Pagination requests are free after initial search
- **Same Format:** Returns identical response structure as search request
- **Token Persistence:** Page tokens remain valid for continued navigation

### Search Strategies

**1. Broad Discovery (OR Operator)**
```json
{
  "query_text": "car chase scene",
  "search_options": ["visual", "audio"],
  "operator": "or",
  "threshold": "low"
}
```

**2. Precise Matching (AND Operator)**
```json
{
  "query_text": "police siren",
  "search_options": ["visual", "audio"],
  "operator": "and",
  "threshold": "high",
  "adjust_confidence_level": 0.8
}
```

**3. Visual Similarity Search**
```json
{
  "query_media_type": "image",
  "query_media_file": "@reference_image.jpg",
  "search_options": ["visual"],
  "group_by": "video",
  "sort_option": "score"
}
```

**4. Filtered Content Search**
```json
{
  "query_text": "product demonstration",
  "search_options": ["visual"],
  "filter": {
    "duration": {"gte": 60},
    "category": "marketing",
    "needsReview": false
  }
}
```

### Rate Limiting

This endpoint is rate-limited. Monitor your usage and implement appropriate retry logic for production applications.

---

## Video Analysis

The Analyze API suite analyzes videos and generates text content from their visual and audio information. Three specialized endpoints provide different levels of customization for various content generation needs.

### Overview

**Endpoint Types:**
- `/gist` - Predefined formats for titles, topics, and hashtags
- `/summarize` - Customizable summaries, chapters, and highlights  
- `/analyze` - Open-ended text generation with custom prompts

**Requirements:** Videos must be indexed with Pegasus model for analysis capabilities.

### Generate Titles, Topics, or Hashtags

**Endpoint:** `POST /v1.3/gist`

```bash
curl -X POST https://api.twelvelabs.io/v1.3/gist \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "video_id": "6298d673f1090f1100476d4c",
    "types": ["title", "topic", "hashtag"]
  }'
```

**Parameters:**
- `video_id` (required): Unique identifier of the video to analyze
- `types` (required): Array of content types to generate
  - `"title"`: Descriptive video title capturing main theme
  - `"topic"`: Central themes for categorization (e.g., "Shopping Vlog Lifestyle")
  - `"hashtag"`: Social media hashtags (e.g., "#BlackFriday")

**Response:**
```json
{
  "id": "56dd2567-9b34-4ee9-9fbb-c20fc283e5bf",
  "title": "From Consumerism to Minimalism: A Journey Toward Sustainable Living",
  "topics": [
    "Shopping Vlog Lifestyle",
    "Minimalism Lifestyle", 
    "Sustainable Living"
  ],
  "hashtags": [
    "#BlackFriday",
    "#Vlog"
  ],
  "usage": {
    "output_tokens": 100
  }
}
```

### Generate Summaries, Chapters, or Highlights

**Endpoint:** `POST /v1.3/summarize`

```bash
curl -X POST https://api.twelvelabs.io/v1.3/summarize \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "video_id": "6298d673f1090f1100476d4c",
    "type": "summary",
    "prompt": "Generate a summary for social media, max two sentences.",
    "temperature": 0.2
  }'
```

**Parameters:**
- `video_id` (required): Unique identifier of the video
- `type` (required): Type of content to generate
  - `"summary"`: Brief overview of key points
  - `"chapter"`: Chronological breakdown with timestamps and descriptions
  - `"highlight"`: Key moments with timestamps and titles
- `prompt` (optional): Custom instructions for output style and format (max 2,000 tokens)
- `temperature` (optional): Creativity control (0-1, default: 0.2)
  - Lower values = more deterministic
  - Higher values = more creative

**Summary Response:**
```json
{
  "summarize_type": "summary",
  "id": "56dd2567-9b34-4ee9-9fbb-c20fc283e5bf",
  "summary": "Black Friday shoppers push through mall crowds as a news reporter discusses shopping mania and its impact. The segment explores how deal-hunting affects people and examines the association between the American dream and material possessions.",
  "usage": {
    "output_tokens": 150
  }
}
```

**Chapter Response:**
```json
{
  "summarize_type": "chapter",
  "id": "chapter-id",
  "chapters": [
    {
      "start": 0,
      "end": 45,
      "chapter_title": "Introduction to Black Friday",
      "chapter_summary": "Opening scene showing crowds gathering at mall entrances"
    },
    {
      "start": 45,
      "end": 120,
      "chapter_title": "Shopping Frenzy Begins", 
      "chapter_summary": "Shoppers rush through stores seeking deals"
    }
  ],
  "usage": {
    "output_tokens": 200
  }
}
```

**Highlight Response:**
```json
{
  "summarize_type": "highlight",
  "id": "highlight-id",
  "highlights": [
    {
      "start": 30,
      "end": 60,
      "highlight": "Massive crowd surge at store entrance",
      "text": "Key moment showing the intensity of Black Friday shopping behavior"
    }
  ],
  "usage": {
    "output_tokens": 120
  }
}
```

### Open-Ended Analysis

**Endpoint:** `POST /v1.3/analyze`

```bash
curl -X POST https://api.twelvelabs.io/v1.3/analyze \
  -H "x-api-key: <YOUR_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{
    "video_id": "6298d673f1090f1100476d4c",
    "prompt": "Generate 5 SEO keywords based on this video content.",
    "temperature": 0.2,
    "stream": false
  }'
```

**Parameters:**
- `video_id` (required): Unique identifier of the video
- `prompt` (required): Detailed instructions for analysis (max 2,000 tokens)
- `temperature` (optional): Creativity control (0-1, default: 0.2)
- `stream` (optional): Enable streaming response (default: true)

**Example Prompts:**
- `"Generate 5 SEO keywords based on this video content"`
- `"Create a table of contents with timestamps for this tutorial video"`
- `"List action items discussed in this meeting recording"`
- `"Write a product description based on this demo video"`
- `"Extract key statistics and data points mentioned"`

**Non-Streamed Response:**
```json
{
  "id": "2a22fd17-7bd4-446a-abd6-b9382cb18f90",
  "data": "1. Black Friday shopping\n2. Consumer behavior\n3. Mall crowds\n4. Retail psychology\n5. Holiday shopping trends"
}
```

**Streamed Response (NDJSON):**
```json
{"data": "1. Black Friday"}
{"data": " shopping\n2. Consumer"}  
{"data": " behavior\n3. Mall crowds"}
{"data": "\n4. Retail psychology"}
{"data": "\n5. Holiday shopping trends"}
```

### Analysis Use Cases

**Content Creation:**
- Blog post titles and descriptions
- Social media content planning
- Video metadata generation
- SEO optimization

**Business Intelligence:**
- Meeting summaries and action items
- Product demo analysis
- Training content breakdown
- Customer feedback extraction

**Media Production:**
- Chapter markers for long-form content
- Highlight reels and clips
- Content categorization
- Archive organization

### Rate Limiting & Performance

- All analysis endpoints are rate-limited
- Streaming responses available for `/analyze` endpoint
- Token usage tracked for billing and optimization
- Processing time varies by video length and complexity

---

## Error Codes

Comprehensive error handling information for troubleshooting API requests and responses.

### HTTP Status Codes

**Success (2xx):**
- `200 OK` - Request successful
- `201 Created` - Resource created successfully

**Client Errors (4xx):**
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Invalid or expired API key
- `404 Not Found` - Resource not found
- `429 Too Many Requests` - Rate limit exceeded

**Server Errors (5xx):**
- `500 Internal Server Error` - Platform error
- `503 Service Unavailable` - Temporary service outage

### Common Error Response Format

```json
{
  "code": "parameter_invalid",
  "message": "The specified parameter value is invalid",
  "docs_url": "https://docs.twelvelabs.io/v1.3/api-reference/error-codes"
}
```

### Error Categories

**Authentication Errors:**
- `api_key_invalid` - Invalid API key format
- `api_key_expired` - API key has expired (2-month rotation)

**Parameter Validation:**
- `parameter_invalid` - Invalid parameter value or format
- `parameter_required` - Required parameter missing

**Resource Errors:**
- `index_not_found` - Specified index does not exist  
- `video_not_found` - Video ID not found in index
- `task_not_found` - Task ID does not exist

**Rate Limiting:**
- `rate_limit_exceeded` - Too many requests in time window

**Video Processing:**
- `video_invalid_format` - Unsupported video format
- `video_too_large` - File exceeds size limits
- `video_processing_failed` - Error during indexing

**Search Errors:**
- `search_options_invalid` - Invalid search options for index model
- `query_too_long` - Query exceeds maximum length

**Analysis Errors:**
- `model_not_supported` - Index lacks required model for analysis
- `prompt_too_long` - Prompt exceeds 2,000 token limit

### Troubleshooting Guide

**401 Unauthorized:**
1. Verify API key is correct
2. Check if API key has expired (regenerate every 2 months)
3. Ensure proper header format: `x-api-key: <YOUR_KEY>`

**404 Not Found:**
1. Confirm resource IDs are valid
2. Check if video has completed indexing
3. Verify index contains the specified video

**429 Rate Limited:**
1. Implement exponential backoff retry logic
2. Monitor usage patterns
3. Consider request batching

**Video Upload Issues:**
1. Verify video meets format requirements
2. Check file size (max 2GB)
3. Ensure aspect ratio compliance
4. Validate duration limits per model

### Best Practices

**Error Handling:**
- Always check HTTP status codes
- Parse error response for specific codes
- Implement retry logic for transient errors
- Log errors for debugging and monitoring

**API Key Management:**
- Store keys securely
- Rotate keys proactively
- Monitor for unauthorized usage
- Use environment variables

**Request Optimization:**
- Validate parameters before sending
- Use appropriate search options
- Implement caching for repeated queries
- Monitor token usage for analysis endpoints

---

## API Reference Coverage

This document covers the core Twelve Labs API endpoints:
- ✅ **Manage indexes** - Create, list, retrieve, update, delete indexes
- ✅ **Upload videos** - Video indexing tasks with status tracking  
- ✅ **Manage videos** - List, retrieve, update, delete videos
- ✅ **Any-to-video search** - Text and image-based semantic search
- ✅ **Analyze videos** - Generate titles, summaries, and custom content
- ✅ **Error codes** - Comprehensive error handling guide

**Additional API Categories** (see [full documentation](https://docs.twelvelabs.io/v1.3/api-reference)):
- Create video embeddings
- Create text, image, and audio embeddings

---

## Summary

This API reference provides comprehensive documentation for the core Twelve Labs Video Understanding Platform capabilities. The API enables developers to:

1. **Organize** video content with flexible indexing and metadata
2. **Upload** videos with robust processing pipelines and status tracking
3. **Search** content using natural language and visual similarity queries
4. **Analyze** videos to generate titles, summaries, and custom insights
5. **Handle** errors gracefully with detailed troubleshooting guides

**Getting Started:** Create an index → Upload videos → Search or analyze content  
**Next Steps:** Explore embeddings, advanced workflows, and integrations in the full documentation

*For detailed endpoint documentation, interactive examples, and SDK references, visit the [official Twelve Labs documentation](https://docs.twelvelabs.io/v1.3/api-reference).*