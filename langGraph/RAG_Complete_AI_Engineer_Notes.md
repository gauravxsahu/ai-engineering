# RAG (Retrieval-Augmented Generation)

## Complete Learning Notes & Implementation Guide for AI Engineers

A revision-friendly guide to understanding, implementing, evaluating,
and deploying RAG applications using JavaScript, LangChain, and
LangGraph.

------------------------------------------------------------------------

## Table of Contents

1.  [What is RAG?](#1-what-is-rag)
2.  [Why Do We Need RAG?](#2-why-do-we-need-rag)
3.  [RAG Architecture](#3-rag-architecture)
4.  [Indexing Pipeline](#4-indexing-pipeline)
5.  [Embeddings](#5-embeddings)
6.  [Vector Databases](#6-vector-databases)
7.  [Similarity Search](#7-similarity-search)
8.  [Retrievers](#8-retrievers)
9.  [Augmentation and Generation](#9-augmentation-and-generation)
10. [Types of RAG](#10-types-of-rag)
11. [Advanced RAG Techniques](#11-advanced-rag-techniques)
12. [RAG vs Fine-Tuning](#12-rag-vs-fine-tuning)
13. [JavaScript + LangChain
    Implementation](#13-javascript--langchain-implementation)
14. [Production RAG Architecture](#14-production-rag-architecture)
15. [RAG Evaluation](#15-rag-evaluation)
16. [Common Mistakes](#16-common-rag-mistakes)
17. [Important Terminology](#17-important-rag-terminology)
18. [Learning Roadmap](#18-learning-roadmap)
19. [Projects to Build](#19-projects-to-build)
20. [Interview Questions](#20-interview-questions)
21. [Quick Revision](#21-quick-revision)

------------------------------------------------------------------------

## 1. What is RAG?

**RAG stands for Retrieval-Augmented Generation.**

RAG is an AI architecture in which an application retrieves relevant
information from an external knowledge source and provides that
information to a Large Language Model (LLM) before the model generates
an answer.

In simple words, RAG connects an LLM to your own data.

Instead of relying only on the information learned during model
training, the application searches an external knowledge base at runtime
and supplies useful context to the model.

### Example: College AI Assistant

Imagine that you are building an AI assistant for a college. You add:

-   College policies
-   Attendance rules
-   Placement guidelines
-   Fee structures
-   Course information

A student asks:

> What is the minimum attendance required?

**Without RAG:** The LLM may answer from its general training knowledge
and could provide an incorrect college-specific answer.

**With RAG:**

1.  The application receives the question.
2.  It searches the college documents.
3.  It retrieves the relevant passage.
4.  It sends the passage and question to the LLM.
5.  The LLM generates an answer grounded in the supplied information.

Example answer:

> The minimum attendance requirement is 75%, according to the provided
> college policy.

RAG can improve grounding, but it does not guarantee that every answer
will be correct.

## 2. Why Do We Need RAG?

LLMs have limitations:

1.  They may hallucinate or generate unsupported information.
2.  They do not automatically know your private company data.
3.  Their training knowledge may be outdated.
4.  They cannot automatically access your internal documents.
5.  Prompting alone is not a practical way to provide a large,
    frequently changing knowledge base.

RAG helps an application:

-   Answer questions using private or domain-specific documents.
-   Keep knowledge up to date by updating the data source.
-   Provide evidence or source references for answers.
-   Avoid sending entire document collections to the LLM.
-   Connect LLMs to business and organizational knowledge.

## 3. RAG Architecture

RAG has two major pipelines:

1.  **Indexing pipeline:** prepares documents so they can be searched.
2.  **Retrieval and generation pipeline:** finds relevant information
    when a user asks a question.

``` text
                 INDEXING PIPELINE

 Documents (PDF, TXT, DOCX, Web, DB)
                    |
                    v
              Document Loader
                    |
                    v
                 Chunking
                    |
                    v
                Embedding
                    |
                    v
             Vector Database


           RETRIEVAL & GENERATION

                User Query
                    |
                    v
              Query Embedding
                    |
                    v
              Similarity Search
                    |
                    v
             Relevant Documents
                    |
                    v
              Context Building
                    |
                    v
             Context + Question
                    |
                    v
                    LLM
                    |
                    v
               Final Answer
```

**Remember:** Indexing generally happens when documents are added or
updated. Retrieval happens when users ask questions. You normally do not
re-embed the entire knowledge base for every question.

## 4. Indexing Pipeline

### 4.1 Document Loading

A document loader extracts content from a data source and converts it
into a form that the application can process.

Possible sources:

-   PDF
-   TXT
-   DOCX
-   HTML pages
-   Websites
-   Databases
-   Cloud storage
-   Internal documentation systems

Example source files:

``` text
college-policy.pdf
placement-guidelines.pdf
attendance-rules.txt
```

A loader may also preserve metadata such as the source filename, page
number, URL, or document ID.

### 4.2 Text Splitting (Chunking)

Chunking means dividing a large document into smaller pieces called
**chunks**.

Example:

``` text
Original document:
Artificial Intelligence enables machines to perform tasks
that normally require human intelligence. Machine learning
is a subset of AI. Deep learning is a subset of machine learning.
```

Possible chunks:

``` text
Chunk 1:
Artificial Intelligence enables machines to perform tasks
that normally require human intelligence.

Chunk 2:
Machine learning is a subset of AI.

Chunk 3:
Deep learning is a subset of machine learning.
```

Why chunk?

-   A whole document may be too large to embed or send as context.
-   Smaller passages can make retrieval more precise.
-   It reduces irrelevant information in the prompt.
-   It helps manage model context and token limits.

#### Chunk Size

The maximum target size of a chunk, usually measured in characters or
tokens depending on the splitter.

#### Chunk Overlap

The amount of text shared between consecutive chunks.

``` text
Chunk 1:
AI enables machines to perform intelligent tasks.

Chunk 2:
perform intelligent tasks. Machine learning is a subset of AI.
```

The repeated phrase is the overlap. It can help preserve meaning when a
sentence or idea crosses a chunk boundary.

#### Common Chunking Strategies

  -----------------------------------------------------------------------
  Strategy                            Description
  ----------------------------------- -----------------------------------
  Fixed-size                          Splits text into pieces of a
                                      configured size

  Recursive character                 Tries preferred separators such as
                                      paragraphs, lines, and spaces

  Sentence-based                      Splits around sentence boundaries

  Semantic                            Uses meaning or topic changes to
                                      decide boundaries

  Structure-based                     Respects headings, pages, sections,
                                      tables, or document layout
  -----------------------------------------------------------------------

**Practical guidance:** Very small chunks may lose context. Very large
chunks may include irrelevant material. Choose chunk size and overlap
based on document structure, retrieval tests, and the embedding model.

## 5. Embeddings

An embedding is a numerical representation of text (or another input
type) in a vector space. Embedding models are trained so that useful
semantic relationships can be represented by the geometry of these
vectors.

Illustrative example:

``` javascript
const text = "What is artificial intelligence?";

const embedding = [0.21, 0.45, 0.78, 0.12, 0.89];
```

Real embeddings commonly contain hundreds or thousands of dimensions.
The numbers above are only an example.

### Why Are Embeddings Useful?

Consider:

-   "What is artificial intelligence?"
-   "Explain AI."

The wording differs, but the meaning is similar. Embeddings can help a
search system recognize that relationship.

### Embedding Workflow

``` text
Text
  |
  v
Embedding Model
  |
  v
Numerical Vector
  |
  v
Vector Database
```

### Common Embedding Models

-   OpenAI embedding models
-   Google embedding models
-   BGE embedding models
-   Sentence Transformers

**Important:** Use compatible embedding models and vector dimensions
when indexing documents and embedding user queries. Changing the
embedding model usually requires re-embedding the indexed content.

## 6. Vector Databases

A vector database stores vectors and associated information, and
supports searching for vectors that are similar to a query vector.

A stored record may look like this:

``` json
{
  "id": "chunk_101",
  "text": "Students must maintain 75% attendance.",
  "embedding": [0.21, 0.45, 0.78],
  "metadata": {
    "source": "attendance-policy.pdf",
    "page": 5
  }
}
```

The vector shown is shortened for illustration. A real record contains
the full embedding.

### Why Use a Vector Database?

A traditional relational database is excellent for structured data,
exact matching, joins, and filters. A vector database adds efficient
similarity search over numerical embeddings.

For example, a user asks:

> What attendance is needed for exams?

A document says:

> Students must maintain a minimum attendance of 75%.

Semantic search may retrieve the document even though the wording is
different.

### Popular Options

  Database                Description
  ----------------------- --------------------------------------------------
  Chroma                  Convenient for local development and prototypes
  Pinecone                Managed vector database
  Qdrant                  Vector search engine with filtering capabilities
  Weaviate                Vector database with multiple search features
  Milvus                  Vector database designed for large-scale use
  PostgreSQL + pgvector   Adds vector search to PostgreSQL

Choose based on scale, hosting, filtering, operational requirements,
cost, and the rest of your application stack.

## 7. Similarity Search

Similarity search finds vectors that are close or relevant to the query
vector.

Typical flow:

1.  Convert the user question into an embedding.
2.  Compare it with stored document embeddings.
3.  Rank candidate chunks using a similarity or distance metric.
4.  Return the most relevant results.

### Common Metrics

**Cosine similarity:** Measures the cosine of the angle between two
vectors. Commonly used for semantic similarity.

**Dot product:** Computes the sum of the products of corresponding
vector dimensions. Its behavior depends on vector normalization and the
embedding model.

**Euclidean distance:** Measures straight-line distance between two
vectors.

Do not assume that a higher score is always better: some systems return
distances where lower is better, while others return similarity scores
where higher is better.

### Top-K

Top-K is the number of candidate results requested from retrieval.

For example, `k: 3` asks the retriever for up to three relevant
documents. More results are not always better: irrelevant chunks can
dilute the context and increase token cost.

## 8. Retrievers

A retriever is an interface or component that accepts a query and
returns relevant documents.

LangChain example:

``` javascript
const retriever = vectorStore.asRetriever({
  k: 3
});

const documents = await retriever.invoke(
  "What is machine learning?"
);
```

-   `vectorStore` contains indexed documents.
-   `asRetriever()` creates a retriever interface.
-   `k: 3` requests up to three results.
-   `invoke()` runs retrieval.

### Vector Database vs Retriever

  -----------------------------------------------------------------------
  Vector Database                     Retriever
  ----------------------------------- -----------------------------------
  Stores vectors and associated data  Provides a document-retrieval
                                      interface

  Supports similarity search          Accepts a query and returns
                                      documents

  Manages indexed records             May combine search, filtering, and
                                      retrieval logic
  -----------------------------------------------------------------------

A retriever does not have to use a vector database. It can also retrieve
from keyword search, databases, APIs, or a combination of sources.

## 9. Augmentation and Generation

### 9.1 Augmentation

After retrieval, the application places relevant information into the
prompt sent to the LLM.

Example:

``` text
System instruction:
You are a college assistant. Answer using the supplied context.
If the answer is not present, say that you do not have enough information.

Context:
Students must maintain a minimum attendance of 75%
to appear in examinations.

Question:
What is the minimum attendance required?
```

The retrieved text is the context. Combining it with the question and
instructions is the augmentation step.

### 9.2 Generation

The LLM receives:

1.  System instructions
2.  Retrieved context
3.  User question

It then generates a response.

Example:

``` text
The minimum attendance required is 75%.
```

RAG improves the information available to the LLM. It does not make the
LLM infallible. The model can still misunderstand, ignore, or
misrepresent context.

## 10. Types of RAG

### 10.1 Naive RAG

The basic approach:

``` text
Documents
   |
Chunking
   |
Embeddings
   |
Vector Database
   |
User Query
   |
Similarity Search
   |
Retrieved Context
   |
LLM
   |
Answer
```

Characteristics:

-   Straightforward vector retrieval.
-   Direct context injection.
-   Easy to build and understand.
-   A useful starting point for learning.

### 10.2 Advanced RAG

Advanced RAG improves the quality of retrieval and the context supplied
to the LLM.

Common techniques:

-   Query rewriting
-   Hybrid search
-   Reranking
-   Metadata filtering
-   Multi-query retrieval
-   Contextual compression
-   Parent-document retrieval

### 10.3 Agentic RAG

Agentic RAG uses an agent or workflow to decide how retrieval should
happen.

An agent may decide:

-   Whether retrieval is needed.
-   Which knowledge source to search.
-   Which retrieval tool to call.
-   Whether the retrieved information is sufficient.
-   Whether another search is necessary.
-   When to produce the final answer.

Example:

``` text
             User Question
                   |
                   v
                Agent
                   |
                   v
          Decide whether to retrieve
                   |
                   v
           Search knowledge source
                   |
                   v
         Evaluate retrieved information
                   |
             Is it sufficient?
              /          \
            No            Yes
            |              |
       Search again        v
                      Generate answer
```

LangGraph can be used to implement this as a controlled, stateful
workflow. Agentic RAG is not automatically better for every use case; a
simple retriever is often cheaper and more predictable.

## 11. Advanced RAG Techniques

### 11.1 Hybrid Search

Hybrid search combines:

-   **Keyword search:** Finds exact words or terms. BM25 is a common
    lexical ranking method.
-   **Vector search:** Finds semantically similar content.

Example query: "GPT API pricing"

Keyword search may find exact mentions of "GPT" and "pricing". Vector
search may find relevant passages that discuss model costs using
different wording.

The two result lists can be combined and ranked.

### 11.2 Reranking

A reranker evaluates candidate query-document pairs and reorders results
by relevance.

``` text
User Query
    |
    v
Initial Retrieval (e.g. 20 chunks)
    |
    v
Reranker
    |
    v
Rank by query-document relevance
    |
    v
Select best chunks (e.g. 5)
    |
    v
LLM
```

A common design is to retrieve a broader candidate set first, then use a
reranker to select the strongest passages. Reranking adds latency and
cost, so measure whether it improves your application.

### 11.3 Query Rewriting

Query rewriting transforms a user's question into a clearer search
query.

Example:

Previous conversation: "Tell me about RAG."

Follow-up: "What are its advantages?"

Rewritten query: "What are the advantages of Retrieval-Augmented
Generation?"

This is especially useful when a follow-up question depends on
conversational context.

### 11.4 Multi-Query Retrieval

The system generates several search queries from one user question.

Original:

> What is RAG?

Possible queries:

1.  What is Retrieval-Augmented Generation?
2.  How does a RAG architecture work?
3.  Why are retrieval systems used with LLMs?

Retrieve results for each query, then combine and deduplicate them
before final ranking.

### 11.5 Metadata Filtering

Metadata is additional information stored with a document or chunk.

Example:

``` json
{
  "source": "placement.pdf",
  "department": "CSE",
  "year": 2026,
  "category": "placement"
}
```

A search can filter by metadata, for example, only searching documents
for the CSE department.

**Security warning:** Metadata filters can also enforce access
boundaries, but only if they are derived from trusted server-side
identity and authorization logic. Never trust a client-provided user ID
or tenant ID as the sole access-control check.

### 11.6 Contextual Compression

Retrieved chunks may contain relevant information mixed with unrelated
text. Contextual compression extracts or keeps the parts useful for the
current query before sending them to the LLM.

Potential benefits:

-   Less irrelevant context.
-   Lower token usage.
-   More focused prompts.

Compression itself can accidentally remove important details, so
evaluate the output.

### 11.7 Parent-Document Retrieval

Sometimes a small chunk is best for finding a match, but the LLM needs
more surrounding context.

Workflow:

1.  Split documents into small child chunks.
2.  Index and retrieve those child chunks.
3.  Map each child to its parent section or document.
4.  Supply the appropriate larger context to the LLM.

This balances precise retrieval with sufficient context.

### 11.8 Graph RAG

Graph RAG represents entities and their relationships in a graph and
uses those relationships during retrieval.

Example:

``` text
Student
   |
 Enrolled In
   |
 Course
   |
 Belongs To
   |
Department
```

It can help with questions that require connecting information across
entities and relationships. Graph-based systems require additional
extraction, graph construction, and maintenance.

## 12. RAG vs Fine-Tuning

  -----------------------------------------------------------------------
  RAG                                 Fine-tuning
  ----------------------------------- -----------------------------------
  Retrieves external information at   Updates model weights through
  runtime                             additional training

  Knowledge can be changed by         Changing learned behavior may
  updating the data source            require another training run

  Useful for private and frequently   Useful for adapting behavior,
  changing knowledge                  style, or task performance

  Requires retrieval infrastructure   Requires training data and training
                                      infrastructure

  Can provide source references       Does not inherently provide source
                                      references
  -----------------------------------------------------------------------

### When to Use RAG

-   Answer questions about private documents.
-   Use frequently changing knowledge.
-   Search large document collections.
-   Provide citations or evidence.
-   Connect an LLM to company data.

### When to Consider Fine-Tuning

-   Adapt a model to a specialized task.
-   Improve consistent output patterns or style.
-   Teach behavior that is difficult to achieve reliably through
    prompting alone.
-   Use high-quality task-specific examples.

RAG and fine-tuning can be combined. They solve different problems.

## 13. JavaScript + LangChain Implementation

This section demonstrates the main pieces of a basic RAG pipeline.
Package APIs can change, so check the current official documentation
when setting up a project.

### 13.1 Example Project Structure

``` text
rag-app/
├── src/
│   ├── config/
│   │   └── embeddings.js
│   ├── ingestion/
│   │   └── ingest.js
│   ├── retrieval/
│   │   └── retriever.js
│   └── chat.js
├── .env
└── package.json
```

### 13.2 Install Dependencies

``` bash
npm install @langchain/core
npm install @langchain/google-genai
npm install @langchain/community
npm install @langchain/textsplitters
npm install chromadb
npm install dotenv
```

You also need a running Chroma server and a valid Google API key.

Example `.env`:

``` env
GOOGLE_API_KEY=your_api_key
```

Do not commit `.env` or expose API keys in frontend code.

### 13.3 Initialize Embeddings

``` javascript
import "dotenv/config";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

export const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
  apiKey: process.env.GOOGLE_API_KEY
});
```

The embedding model converts text into vectors.

### 13.4 Create Documents

``` javascript
import { Document } from "@langchain/core/documents";

const documents = [
  new Document({
    pageContent: `
      Artificial Intelligence enables machines
      to perform tasks that normally require
      human intelligence.
    `,
    metadata: {
      source: "ai-notes.pdf",
      category: "AI"
    }
  }),
  new Document({
    pageContent: "Machine learning is a subset of AI.",
    metadata: {
      source: "ml-notes.pdf",
      category: "ML"
    }
  })
];
```

A LangChain `Document` commonly contains `pageContent` and `metadata`.

### 13.5 Chunk Documents

``` javascript
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 200,
  chunkOverlap: 50
});

const chunks = await splitter.splitDocuments(documents);

console.log(chunks);
```

The splitter returns smaller documents and carries metadata forward.

### 13.6 Store Chunks in Chroma

``` javascript
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { embeddings } from "./config/embeddings.js";

const vectorStore = await Chroma.fromDocuments(
  chunks,
  embeddings,
  {
    collectionName: "ai_knowledge",
    url: "http://localhost:8000"
  }
);
```

This example creates a collection and indexes the chunks. For a real
application, design persistent indexing and re-ingestion carefully so
that restarting the server does not create duplicate records.

### 13.7 Create a Retriever

``` javascript
const retriever = vectorStore.asRetriever({
  k: 3
});
```

### 13.8 Retrieve Relevant Documents

``` javascript
const question = "What is machine learning?";

const relevantDocs = await retriever.invoke(question);

console.log(relevantDocs);
```

### 13.9 Send Retrieved Context to the LLM

``` javascript
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0
});

const context = relevantDocs
  .map((doc) => doc.pageContent)
  .join("\n\n");

const response = await llm.invoke(`
You are an AI assistant.

Answer using the supplied context.
If the answer is not present in the context,
say that you do not have enough information.

Context:
${context}

Question:
${question}
`);

console.log(response.content);
```

This demonstrates the basic flow:

``` text
Documents
   -> Chunking
   -> Embeddings
   -> Vector Store
   -> Retriever
   -> Context
   -> LLM
   -> Answer
```

For a complete application, add PDF parsing, persistent storage,
document IDs, update/delete handling, API routes, validation, error
handling, access control, and source citations.

## 14. Production RAG Architecture

A production application needs more than embeddings and vector search.

``` text
                         FRONTEND
                            |
                            v
                       BACKEND API
                            |
                 +----------+----------+
                 |                     |
                 v                     v
             Upload API             Chat API
                 |                     |
                 v                     v
             File Storage        Query Processing
                 |                     |
                 v                     v
          Background Queue       Query Embedding
                 |                     |
                 v                     v
           Text Extraction           Retrieval
                 |                     |
                 v                     v
              Chunking               Reranking
                 |                     |
                 v                     v
             Embeddings          Context Building
                 |                     |
                 v                     v
          Vector Database             LLM
                                       |
                                       v
                                  Final Answer
```

### Common Components

  Component           Responsibility
  ------------------- -----------------------------------------------------
  Node.js / Express   Backend APIs
  PostgreSQL          Users, document metadata, permissions, chat records
  Object storage      Original uploaded files
  Redis / Queue       Background processing and caching where appropriate
  Embedding model     Convert text into vectors
  Vector database     Store and retrieve embeddings
  LLM                 Generate answers
  LangChain           Compose model, prompt, and retrieval components
  LangGraph           Orchestrate stateful or agentic workflows
  Monitoring          Track errors, latency, costs, and quality

### Production Considerations

1.  Authentication and authorization.
2.  Document-level and tenant-level access control.
3.  Persistent vector storage.
4.  Background document processing.
5.  Retry and failure handling.
6.  Document update and deletion.
7.  Rate limiting and abuse prevention.
8.  Token and API cost management.
9.  Logging and monitoring.
10. Retrieval and answer evaluation.
11. Source attribution and citation handling.
12. Protection against prompt injection in retrieved documents.

**Security principle:** Apply authorization before retrieved content is
passed to the LLM. A user must never receive chunks from another user or
tenant merely because those chunks are semantically similar.

## 15. RAG Evaluation

Building a RAG pipeline is not enough. You must measure whether it
retrieves useful information and generates grounded answers.

### 15.1 Retrieval Evaluation

Question: Did the retriever find the right documents?

Common metrics:

-   **Precision@K:** Of the top K retrieved results, what fraction is
    relevant?
-   **Recall@K:** Of all known relevant results, what fraction appears
    in the top K?
-   **MRR (Mean Reciprocal Rank):** How highly is the first relevant
    result ranked, averaged across queries?
-   **NDCG:** Measures ranking quality while accounting for relevance
    and result position.

### 15.2 Generation Evaluation

Question: Did the LLM use the retrieved context correctly?

Useful dimensions:

-   **Faithfulness:** Is the answer supported by the supplied context?
-   **Answer relevance:** Does it answer the user's question?
-   **Context relevance:** Is the retrieved context useful for the
    question?
-   **Correctness:** Does the answer match a trusted reference answer?
-   **Citation accuracy:** Do the cited sources actually support the
    claims?

### Example

Question:

> What is the attendance requirement?

Retrieved context:

> Minimum attendance is 75%.

Generated answer:

> Students need 75% attendance.

This is grounded in the retrieved passage.

If the answer says 85%, retrieval may be correct but generation is not
faithful to the context.

## 16. Common RAG Mistakes

1.  Using chunks that are too large.
2.  Using chunks that are too small.
3.  Choosing an unsuitable embedding model.
4.  Using incompatible embedding dimensions.
5.  Ignoring document metadata.
6.  Retrieving too many irrelevant chunks.
7.  Skipping evaluation of retrieval quality.
8.  Sending excessive context to the LLM.
9.  Assuming RAG completely eliminates hallucinations.
10. Re-embedding all documents unnecessarily.
11. Failing to handle document updates and deletion.
12. Ignoring tenant and document permissions.
13. Not preserving source information for citations.
14. Failing to test with realistic user questions.

## 17. Important RAG Terminology

  Term                Meaning
  ------------------- ---------------------------------------------------
  RAG                 Retrieval-Augmented Generation
  Indexing            Preparing and storing content for search
  Chunk               A smaller piece of a document
  Chunking            Dividing documents into smaller pieces
  Chunk overlap       Text shared by neighboring chunks
  Embedding           Numerical representation of input
  Vector              Array of numerical values
  Vector database     System for storing and searching vectors
  Similarity search   Finds vectors close to a query vector
  Retriever           Component that returns relevant documents
  Top-K               Number of candidate results requested
  Context             Information supplied to the LLM
  Grounding           Supporting an answer with supplied evidence
  Reranking           Reordering candidate results by relevance
  Hybrid search       Combination of lexical and vector search
  Metadata            Additional information about a document or chunk
  Hallucination       Unsupported or fabricated model output
  Query rewriting     Transforming a query to improve search
  Context window      Amount of input/output context a model can handle
  Agentic RAG         Agent-controlled retrieval workflow
  Graph RAG           Retrieval using a knowledge graph

## 18. Learning Roadmap

A suggested 21-day learning sequence:

  Day   Topic
  ----- -----------------------------
  1     RAG fundamentals
  2     RAG architecture
  3     Document loaders
  4     Text splitting and chunking
  5     Embeddings
  6     Vector databases
  7     Similarity search
  8     Retrievers
  9     Build basic RAG
  10    Metadata filtering
  11    Hybrid search
  12    Reranking
  13    Query rewriting
  14    Multi-query retrieval
  15    Contextual compression
  16    Parent-document retrieval
  17    Advanced RAG
  18    RAG evaluation
  19    Agentic RAG
  20    LangGraph integration
  21    Production RAG architecture

Do not only read these topics. Implement each major concept and test it
with questions for which you know the expected answer.

## 19. Projects to Build

### Project 1: Chat with PDF --- Beginner

Features:

-   Upload a PDF.
-   Extract text.
-   Split text into chunks.
-   Generate embeddings.
-   Store vectors in ChromaDB.
-   Ask questions.
-   Retrieve relevant chunks.
-   Generate answers with source references.

### Project 2: Company Knowledge Assistant --- Intermediate

Features:

-   Multiple document uploads.
-   User authentication.
-   Document management.
-   Metadata filtering.
-   Hybrid search.
-   Reranking.
-   Source citations.
-   Chat history.
-   PostgreSQL integration.
-   Document-level access control.

### Project 3: Agentic Research Assistant --- Advanced

Features:

-   LangGraph orchestration.
-   Multiple retrieval tools.
-   Query rewriting.
-   Reranking.
-   Agent-controlled retrieval.
-   Answer evaluation.
-   Source citations.
-   Human approval for sensitive actions or decisions.

## 20. Interview Questions

### Basic

1.  What is RAG?
2.  Why do we need RAG?
3.  Explain the RAG architecture.
4.  What are embeddings?
5.  What is a vector database?
6.  What is chunking?
7.  What is chunk overlap?
8.  What is similarity search?
9.  What is a retriever?
10. What is the difference between an embedding and a vector?

### Intermediate

11. What is cosine similarity?
12. What is the difference between vector search and keyword search?
13. What is hybrid search?
14. What is reranking?
15. What is metadata filtering?
16. What is query rewriting?
17. What is contextual compression?
18. What is parent-document retrieval?
19. How do you optimize retrieval quality?
20. How can you reduce unsupported answers in RAG?

### Advanced

21. What is Agentic RAG?
22. What is Graph RAG?
23. How would you design a production RAG system?
24. How do you evaluate a RAG application?
25. How would you handle millions of documents?
26. How do you handle document updates and deletion?
27. How do you implement multi-tenant RAG securely?
28. How do you reduce RAG latency?
29. How do you reduce embedding and LLM costs?
30. How would you implement Agentic RAG using LangGraph?

## 21. Quick Revision

If you forget the details, remember this sequence:

### Indexing

``` text
Documents
    |
    v
Document Loading
    |
    v
Chunking
    |
    v
Embeddings
    |
    v
Vector Database
```

### Retrieval and Generation

``` text
User Query
    |
    v
Query Embedding
    |
    v
Similarity Search
    |
    v
Relevant Chunks
    |
    v
Context + Question
    |
    v
LLM
    |
    v
Final Answer
```

### The Five Core Concepts

1.  **Chunking:** How and why documents are divided.
2.  **Embeddings:** How text is represented as numerical vectors.
3.  **Vector database:** How vectors are stored and searched.
4.  **Retrieval:** How relevant information is found.
5.  **Generation:** How the LLM uses retrieved context to answer.

### Self-Test

You should be able to explain these without looking at the notes:

-   Why do we need chunking?
-   What does an embedding model do?
-   Why do we embed the user query?
-   How does a vector database find similar content?
-   What does `k` mean in a retriever?
-   What is the difference between indexing and retrieval?
-   How does retrieved context reach the LLM?
-   What is the difference between Naive RAG and Agentic RAG?
-   How do hybrid search and reranking improve retrieval?
-   How do you evaluate a RAG system?
-   How do you prevent one tenant from retrieving another tenant's
    documents?

### Final Advice

Do not just memorize RAG definitions. Understand the complete data flow:

**Document → Chunk → Embedding → Vector Store → Retrieval → Context →
LLM → Answer**

Your goal as an AI Engineer is to be able to design, implement,
evaluate, secure, and deploy a production-ready RAG system
independently.

------------------------------------------------------------------------

## Official Documentation

-   LangChain JS:
    https://docs.langchain.com/oss/javascript/langchain/overview
-   LangGraph JS:
    https://docs.langchain.com/oss/javascript/langgraph/overview
-   Chroma: https://docs.trychroma.com/
-   Qdrant: https://qdrant.tech/documentation/
-   Pinecone: https://docs.pinecone.io/
-   OpenAI API: https://platform.openai.com/docs/

*Note: Libraries and model APIs evolve. Check their official
documentation for current package names, supported models, and
configuration options before implementing.*
