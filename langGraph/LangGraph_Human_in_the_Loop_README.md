# Human-in-the-Loop (HITL) with LangGraph.js

A beginner-friendly, end-to-end example of **Human-in-the-Loop (HITL)**
using LangGraph.js and Google Gemini.

The workflow generates an email draft, pauses for a human decision, and
then either sends the email or rejects it.

> **Core idea:** An AI workflow should not automatically perform every
> important action. For sensitive actions---sending emails, issuing
> refunds, deleting records, deploying code, or transferring money---it
> can pause and wait for human approval.

------------------------------------------------------------------------

## Table of Contents

1.  [What is Human-in-the-Loop?](#1-what-is-human-in-the-loop)
2.  [What we are building](#2-what-we-are-building)
3.  [Workflow diagram](#3-workflow-diagram)
4.  [How HITL works in LangGraph](#4-how-hitl-works-in-langgraph)
5.  [Project setup](#5-project-setup)
6.  [Environment variables](#6-environment-variables)
7.  [Complete implementation](#7-complete-implementation)
8.  [Run the workflow](#8-run-the-workflow)
9.  [Understand the execution step by
    step](#9-understand-the-execution-step-by-step)
10. [How to reject or edit a draft](#10-how-to-reject-or-edit-a-draft)
11. [How this fits into a React + Express
    application](#11-how-this-fits-into-a-react--express-application)
12. [Important concepts](#12-important-concepts)
13. [Common mistakes](#13-common-mistakes)
14. [Production checklist](#14-production-checklist)
15. [Quick revision](#15-quick-revision)

------------------------------------------------------------------------

## 1. What is Human-in-the-Loop?

Human-in-the-Loop (HITL) is a workflow pattern in which an AI system
pauses at a specific point and asks a human to review, approve, reject,
or provide information before continuing.

### Without HITL

``` text
User
  |
  v
AI Agent
  |
  v
Send Email Tool
  |
  v
Email Sent
```

The AI performs the action without asking anyone. If the generated email
is incorrect, it may still be sent.

### With HITL

``` text
User
  |
  v
AI Agent
  |
  v
Generate Email Draft
  |
  v
Human Approval
  |
  +------ Approve ------> Send Email ------> END
  |
  +------ Reject -------> Reject Draft ----> END
```

The human controls whether the sensitive action is allowed to happen.

### Common use cases

  Application              Human approval
  ------------------------ --------------------------------------
  AI email agent           Approve before sending an email
  Banking agent            Approve before a money transfer
  Customer support agent   Approve a refund
  Coding agent             Review code before deployment
  SQL agent                Approve a destructive database query
  E-commerce agent         Approve an order cancellation

------------------------------------------------------------------------

## 2. What we are building

We will build a simple **AI Email Agent**.

Example user request:

``` text
Write an email to my manager requesting a meeting.
```

The workflow will:

1.  Receive the user's request.
2.  Ask Gemini to generate an email draft.
3.  Pause at a human-approval step.
4.  Show the draft and ask for a decision.
5.  Resume when the human approves or rejects.
6.  Send the email only if approved.

For this learning example, the `sendEmail` function prints a message to
the terminal. It does **not** send a real email. You can later replace
it with Gmail, an SMTP service, or another email provider.

------------------------------------------------------------------------

## 3. Workflow diagram

``` text
                       START
                         |
                         v
                  [generateEmail]
                         |
                         v
                  [humanApproval]
                         |
                    interrupt()
                         |
                         v
                 WORKFLOW PAUSED
                         |
             Human reviews the draft
                         |
                  Human responds
                         |
                  Command(resume)
                         |
                         v
                 [humanApproval]
                         |
                  Conditional Edge
                    /        \
                   /          \
             approved        rejected
                |                |
                v                v
           [sendEmail]     [rejectEmail]
                |                |
                v                v
               END              END
```

**Important:** When the workflow resumes from an interrupt, LangGraph
starts the interrupted node again from its beginning. The value supplied
to `Command({ resume: ... })` is returned by the `interrupt()` call.

------------------------------------------------------------------------

## 4. How HITL works in LangGraph

LangGraph provides a few important building blocks for this pattern.

  -----------------------------------------------------------------------
  Concept                             Purpose
  ----------------------------------- -----------------------------------
  `interrupt()`                       Pause graph execution and expose a
                                      value to the caller

  `Command({ resume })`               Resume an interrupted graph with a
                                      human response

  `checkpointer`                      Save graph state so the workflow
                                      can resume

  `thread_id`                         Identify the particular workflow
                                      execution/thread

  Conditional edge                    Route execution based on the
                                      human's decision
  -----------------------------------------------------------------------

### The basic pause-and-resume pattern

Inside a node:

``` javascript
const decision = interrupt({
  question: "May I send this email?",
  draft: state.emailDraft
});

return {
  approval: decision
};
```

To resume the graph:

``` javascript
await graph.invoke(
  new Command({
    resume: "approved"
  }),
  config
);
```

The same `thread_id` and the same checkpointer-backed graph must be used
when resuming.

------------------------------------------------------------------------

## 5. Project setup

### Requirements

-   Node.js
-   A Google Gemini API key
-   Basic JavaScript knowledge
-   Basic understanding of LangGraph nodes and edges

### Create the project

``` bash
mkdir langgraph-human-in-the-loop
cd langgraph-human-in-the-loop

npm init -y
```

Install dependencies:

``` bash
npm install @langchain/langgraph @langchain/core @langchain/google-genai dotenv
```

Set the project to use ES modules. Add this to `package.json`:

``` json
{
  "type": "module",
  "scripts": {
    "start": "node index.js"
  }
}
```

Create these files:

``` text
langgraph-human-in-the-loop/
│
├── index.js
├── .env
├── .gitignore
└── package.json
```

------------------------------------------------------------------------

## 6. Environment variables

Create a `.env` file:

``` env
GOOGLE_API_KEY=your_google_gemini_api_key
```

Create a `.gitignore` file:

``` gitignore
node_modules/
.env
```

Never commit your API key to GitHub.

------------------------------------------------------------------------

## 7. Complete implementation

Create `index.js`:

``` javascript
import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

import {
  StateGraph,
  Annotation,
  START,
  END,
  MemorySaver,
  interrupt,
  Command
} from "@langchain/langgraph";

// --------------------------------------------------
// 1. Initialize the LLM
// --------------------------------------------------

const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0
});

// --------------------------------------------------
// 2. Define the graph state
// --------------------------------------------------

const State = Annotation.Root({
  userRequest: Annotation(),
  emailDraft: Annotation(),
  approval: Annotation()
});

// --------------------------------------------------
// 3. Generate an email draft
// --------------------------------------------------

async function generateEmail(state) {
  console.log("\\n[generateEmail] Generating email draft...");

  const response = await model.invoke([
    [
      "system",
      "You are a professional email-writing assistant. Write a clear, polite email. Include a subject and email body."
    ],
    [
      "human",
      state.userRequest
    ]
  ]);

  const emailDraft =
    typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content);

  console.log("[generateEmail] Draft generated.");

  return {
    emailDraft
  };
}

// --------------------------------------------------
// 4. Pause and ask for human approval
// --------------------------------------------------

function humanApproval(state) {
  console.log("\\n[humanApproval] Waiting for human decision...");

  // This pauses the graph.
  // When resumed, the human's response is returned here.
  const decision = interrupt({
    question: "Do you want to send this email?",
    emailDraft: state.emailDraft,
    allowedDecisions: ["approved", "rejected"]
  });

  return {
    approval: decision
  };
}

// --------------------------------------------------
// 5. Send email (simulated)
// --------------------------------------------------

async function sendEmail(state) {
  console.log("\\n[sendEmail] Sending email...");

  // Demo only: no real email is sent.
  console.log("\\n========== EMAIL SENT (SIMULATED) ==========");
  console.log(state.emailDraft);
  console.log("============================================");

  return {};
}

// --------------------------------------------------
// 6. Handle rejection
// --------------------------------------------------

function rejectEmail(state) {
  console.log("\\n[rejectEmail] Human rejected the email.");
  console.log("The email was NOT sent.");

  return {};
}

// --------------------------------------------------
// 7. Build the graph
// --------------------------------------------------

const graphBuilder = new StateGraph(State)
  .addNode("generateEmail", generateEmail)
  .addNode("humanApproval", humanApproval)
  .addNode("sendEmail", sendEmail)
  .addNode("rejectEmail", rejectEmail)

  .addEdge(START, "generateEmail")
  .addEdge("generateEmail", "humanApproval")

  // Route based on the human's response.
  .addConditionalEdges(
    "humanApproval",
    (state) => {
      if (state.approval === "approved") {
        return "sendEmail";
      }

      if (state.approval === "rejected") {
        return "rejectEmail";
      }

      throw new Error("Invalid approval decision");
    },
    {
      sendEmail: "sendEmail",
      rejectEmail: "rejectEmail"
    }
  )

  .addEdge("sendEmail", END)
  .addEdge("rejectEmail", END);

// --------------------------------------------------
// 8. Compile with a checkpointer
// --------------------------------------------------

const checkpointer = new MemorySaver();

const graph = graphBuilder.compile({
  checkpointer
});

// --------------------------------------------------
// 9. Configure a thread ID
// --------------------------------------------------

const config = {
  configurable: {
    thread_id: "email-workflow-101"
  }
};

// --------------------------------------------------
// 10. Start the workflow
// --------------------------------------------------

async function main() {
  console.log("\\n========== STARTING WORKFLOW ==========");

  const initialResult = await graph.invoke(
    {
      userRequest:
        "Write an email to my manager requesting a meeting to discuss my project progress."
    },
    config
  );

  // The graph pauses at interrupt().
  console.log("\\n========== WORKFLOW PAUSED ==========");

  console.log(
    "Interrupt information:",
    initialResult.__interrupt__
  );

  // In a real application, show this draft in the frontend
  // and collect the human's decision there.
  const humanDecision = "approved";

  console.log("\\nHuman decision:", humanDecision);

  // ------------------------------------------------
  // 11. Resume the workflow
  // ------------------------------------------------

  const finalResult = await graph.invoke(
    new Command({
      resume: humanDecision
    }),
    config
  );

  console.log("\\n========== WORKFLOW COMPLETED ==========");
  console.log(finalResult);
}

main().catch(console.error);
```

> If you use a different model provider, replace the Gemini model
> initialization while keeping the graph structure unchanged.

------------------------------------------------------------------------

## 8. Run the workflow

Execute:

``` bash
npm start
```

The example uses `"approved"` as a hard-coded human decision so you can
see the complete pause-and-resume flow in one run.

To test rejection, change:

``` javascript
const humanDecision = "approved";
```

to:

``` javascript
const humanDecision = "rejected";
```

### Expected execution

For approval:

``` text
========== STARTING WORKFLOW ==========

[generateEmail] Generating email draft...
[generateEmail] Draft generated.

[humanApproval] Waiting for human decision...

========== WORKFLOW PAUSED ==========

Human decision: approved

[humanApproval] Waiting for human decision...

[sendEmail] Sending email...

========== EMAIL SENT (SIMULATED) ==========
...
============================================

========== WORKFLOW COMPLETED ==========
```

For rejection, the `rejectEmail` node runs instead of `sendEmail`.

Notice that the approval node starts again after resuming. This is
expected LangGraph interrupt behavior.

------------------------------------------------------------------------

## 9. Understand the execution step by step

### Step 1: User sends a request

``` javascript
await graph.invoke(
  {
    userRequest: "Write an email requesting a meeting."
  },
  config
);
```

The initial state is passed to the graph.

### Step 2: LLM generates the draft

``` javascript
async function generateEmail(state) {
  const response = await model.invoke(state.userRequest);

  return {
    emailDraft: response.content
  };
}
```

The generated draft is returned as an update to graph state.

### Step 3: Workflow pauses

``` javascript
const decision = interrupt({
  question: "Do you approve this email?",
  emailDraft: state.emailDraft
});
```

At this point:

-   The graph pauses.
-   The interrupt payload is returned to the caller.
-   The checkpointer stores the graph state.
-   The application can show the draft to a human.

### Step 4: Human makes a decision

For example:

``` javascript
const humanDecision = "approved";
```

In a real application, this value comes from a frontend approval button
and is submitted to your backend.

### Step 5: Resume the workflow

``` javascript
await graph.invoke(
  new Command({
    resume: humanDecision
  }),
  config
);
```

LangGraph resumes the interrupted execution using the saved state.

### Step 6: Conditional routing

``` javascript
.addConditionalEdges(
  "humanApproval",
  (state) =>
    state.approval === "approved"
      ? "sendEmail"
      : "rejectEmail"
);
```

The graph chooses the next node based on the human's decision.

------------------------------------------------------------------------

## 10. How to reject or edit a draft

### Pattern A: Approve or reject

The human can return one of two values:

``` javascript
"approved"
```

or:

``` javascript
"rejected"
```

The conditional edge decides what happens next.

### Pattern B: Human edits the draft

You can also let the human edit the draft before approving it.

For example, resume with an object:

``` javascript
await graph.invoke(
  new Command({
    resume: {
      decision: "approved",
      editedDraft: "The human-edited email content..."
    }
  }),
  config
);
```

Then read the response inside the approval node:

``` javascript
function humanApproval(state) {
  const response = interrupt({
    emailDraft: state.emailDraft,
    question: "Review or edit this email."
  });

  return {
    approval: response.decision,
    emailDraft: response.editedDraft ?? state.emailDraft
  };
}
```

The conditional edge can check:

``` javascript
.addConditionalEdges(
  "humanApproval",
  (state) =>
    state.approval === "approved"
      ? "sendEmail"
      : "rejectEmail"
);
```

This is a useful pattern for AI writing agents and customer-support
agents.

------------------------------------------------------------------------

## 11. How this fits into a React + Express application

In a real application, the workflow should not wait for a person inside
one long-running HTTP request.

Use two API calls:

### Overall architecture

``` text
              REACT FRONTEND
                    |
                    v
              EXPRESS BACKEND
                    |
             +------+------+
             |             |
             v             v
         POST /start   POST /resume
             |             |
             v             |
          LANGGRAPH        |
             |             |
             v             |
        Generate Draft     |
             |             |
             v             |
          interrupt()      |
             |             |
             v             |
       SAVE GRAPH STATE    |
             |             |
             v             |
       RETURN DRAFT        |
             |             |
             v             |
       HUMAN APPROVES -----+
                           |
                           v
                    Command(resume)
                           |
                           v
                     Send Email
                           |
                           v
                          END
```

### API design

  -----------------------------------------------------------------------
  Endpoint                            Responsibility
  ----------------------------------- -----------------------------------
  `POST /workflow/start`              Start graph and return interrupt
                                      information

  `POST /workflow/resume`             Receive human decision and resume
                                      graph

  `GET /workflow/:threadId`           Retrieve workflow status/state, if
                                      implemented
  -----------------------------------------------------------------------

The backend should create a unique `thread_id` for each workflow and use
the same ID when resuming it.

**Security:** Never accept an arbitrary thread ID without checking that
the authenticated user is authorized to access that workflow. Validate
the human decision on the server.

**Persistence:** `MemorySaver` is an in-memory checkpointer for learning
and local demos. For a production deployment, configure a persistent
checkpointer supported by your LangGraph setup.

------------------------------------------------------------------------

## 12. Important concepts

### `interrupt()`

Pauses graph execution and sends a payload to the caller.

``` javascript
const answer = interrupt({
  question: "Approve this action?"
});
```

### `Command`

Used to resume a paused graph.

``` javascript
new Command({
  resume: "approved"
});
```

### `MemorySaver`

Stores graph checkpoints in memory.

``` javascript
const checkpointer = new MemorySaver();

const graph = graphBuilder.compile({
  checkpointer
});
```

It is useful for local learning, but in-memory state is not durable
across process restarts.

### `thread_id`

Identifies a workflow thread.

``` javascript
const config = {
  configurable: {
    thread_id: "email-workflow-101"
  }
};
```

Use the same thread ID when resuming the workflow.

### `checkpointer`

A checkpointer saves graph state at execution checkpoints. It makes
pause-and-resume workflows possible.

------------------------------------------------------------------------

## 13. Common mistakes

  -----------------------------------------------------------------------
  Mistake                             Correct approach
  ----------------------------------- -----------------------------------
  Calling `Command({ resume })`       Call `interrupt()` in a graph node
  without first pausing               

  Using a different `thread_id` when  Reuse the original thread ID
  resuming                            

  Resuming with a different           Use the same compatible graph and
  graph/checkpointer setup            persistent checkpoint store

  Assuming `interrupt()` permanently  It pauses; resume it with `Command`
  exits the workflow                  

  Putting an irreversible action      Put the approval step before the
  before `interrupt()`                action

  Assuming `MemorySaver` survives     Use a persistent checkpointer in
  server restarts                     production

  Trusting any human response         Validate allowed decisions on the
                                      server

  Assuming the interrupted node       It restarts from the beginning;
  continues at the exact next line    `interrupt()` returns the resume
                                      value
  -----------------------------------------------------------------------

### Very important: Avoid side effects before the interrupt

Because the interrupted node is re-executed from its beginning, do not
place non-idempotent operations before `interrupt()` in that node.

For example, do not charge a credit card and then call `interrupt()` in
the same node. Put the approval before the payment operation.

------------------------------------------------------------------------

## 14. Production checklist

Before using HITL in a real application:

-   [ ] Use a persistent checkpointer.
-   [ ] Generate a unique thread ID for each workflow.
-   [ ] Authenticate users before allowing approval.
-   [ ] Verify that users can access the requested thread.
-   [ ] Validate decisions such as `approved` and `rejected`.
-   [ ] Keep sensitive credentials on the backend.
-   [ ] Put approval before irreversible actions.
-   [ ] Make external actions idempotent where possible.
-   [ ] Handle timeout, cancellation, and failed external services.
-   [ ] Record who approved an action and when.
-   [ ] Do not expose private workflow state to unauthorized users.

------------------------------------------------------------------------

## 15. Quick revision

Remember these five things:

1.  **HITL** means a human participates in an AI workflow.
2.  **`interrupt()`** pauses the workflow and asks for human input.
3.  **Checkpointer** saves the graph state so it can resume.
4.  **`thread_id`** identifies which workflow should resume.
5.  **`Command({ resume })`** resumes the interrupted workflow with the
    human's response.

### Final workflow to remember

``` text
START
  |
  v
AI GENERATES OUTPUT
  |
  v
interrupt()
  |
  v
HUMAN REVIEWS
  |
  v
Command({ resume })
  |
  v
CONDITIONAL ROUTING
  |
  +------ APPROVED ------> EXECUTE ACTION
  |
  +------ REJECTED ------> STOP / REJECT
  |
  v
END
```

**Key takeaway:** Human-in-the-Loop is a workflow-control pattern, not a
memory feature. The checkpointer preserves the graph state;
`interrupt()` pauses execution; and `Command` resumes it after human
input.

------------------------------------------------------------------------

## Official documentation

-   [LangGraph.js
    documentation](https://docs.langchain.com/oss/javascript/langgraph/overview)
-   [Interrupts and
    Human-in-the-Loop](https://docs.langchain.com/oss/javascript/langgraph/interrupts)
-   [LangGraph
    persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)
