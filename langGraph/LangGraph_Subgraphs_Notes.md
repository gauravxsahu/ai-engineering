# LangGraph Subgraphs — Practical Notes & Checklist

> **Purpose:** A future-friendly reference for understanding, implementing, debugging, and designing subgraphs in LangGraph.js.
>
> **Stack:** JavaScript / Node.js, `@langchain/langgraph`

---

## Table of Contents

1. [What is a Subgraph?](#1-what-is-a-subgraph)
2. [Why Use Subgraphs?](#2-why-use-subgraphs)
3. [Core Terminology](#3-core-terminology)
4. [How Parent and Child Graphs Communicate](#4-how-parent-and-child-graphs-communicate)
5. [Approach A — Shared State Schema](#5-approach-a--shared-state-schema)
6. [Approach B — Different State Schemas](#6-approach-b--different-state-schemas)
7. [Important Things to Take Care Of](#7-important-things-to-take-care-of)
8. [Checkpointing and Thread IDs](#8-checkpointing-and-thread-ids)
9. [Error Handling and Retries](#9-error-handling-and-retries)
10. [Parallel Execution and Reducers](#10-parallel-execution-and-reducers)
11. [Subgraph vs Node vs Tool vs Multi-Agent](#11-subgraph-vs-node-vs-tool-vs-multi-agent)
12. [Recommended Project Structure](#12-recommended-project-structure)
13. [Debugging Checklist](#13-debugging-checklist)
14. [Practice Assignments](#14-practice-assignments)
15. [Quick Revision](#15-quick-revision)

---

## 1. What is a Subgraph?

A **subgraph is a graph used as a node inside another graph (the parent graph)**.

It helps split a large workflow into smaller, focused workflows.

Example: an AI interview application may contain:

- Resume analysis
- Interview question generation
- Answer evaluation
- Feedback generation

Instead of putting every task into one large graph, create a separate graph for each workflow and connect them through a parent graph.

```text
                    PARENT GRAPH
                         |
                  Interview Workflow
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
     Resume Graph   Interview Graph  Evaluation Graph
          |              |              |
          +--------------+--------------+
                         |
                         v
                   Feedback Graph
                         |
                        END
```

A subgraph can contain ordinary JavaScript functions, LLM calls, tools, conditional edges, loops, and even other subgraphs. **A subgraph does not automatically mean an AI agent.**

## 2. Why Use Subgraphs?

| Without subgraphs | With subgraphs |
|---|---|
| One large workflow | Smaller, modular workflows |
| Responsibilities are mixed | Responsibilities are separated |
| Harder to maintain | Easier to maintain |
| Harder to reuse a workflow | Child workflows can be reused |
| Debugging can become difficult | Smaller units are easier to test |

Use subgraphs when an application has distinct workflows, reusable processes, or components that need their own internal logic.

Do not create a subgraph for every tiny function. A normal node is often enough for a small task.

## 3. Core Terminology

| Term | Meaning |
|---|---|
| Parent graph | The main graph that coordinates the overall workflow |
| Child graph / subgraph | A smaller graph embedded in the parent |
| State | Data available to nodes during graph execution |
| State schema | Defines the state fields and their update behaviour |
| Node | A unit of work that reads state and returns updates |
| Edge | Defines the next execution path |
| Adapter node | A normal node that maps data between different state schemas |
| Compile | Prepares a graph for execution |
| Checkpointer | Saves graph execution state |
| Thread ID | Identifies a particular graph thread / conversation |

---

## 4. How Parent and Child Graphs Communicate

There are two common integration patterns:

### Pattern A: Shared / compatible state schemas

Parent and child expose compatible state fields. The compiled child graph can be registered directly as a node in the parent.

### Pattern B: Different state schemas

The parent and child use different field names or data structures. Use an adapter node to:

1. Read the required fields from parent state.
2. Build the child graph's input.
3. Invoke the child graph.
4. Read the child's result.
5. Return mapped updates to the parent state.

Choose the pattern based on the workflow boundary. Do not force unrelated workflows to share one large state schema.

---

## 5. Approach A — Shared State Schema

### Folder structure

```text
subgraph-demo/
├── package.json
├── child.js
└── parent.js
```

### Step 1: Set up the project

```bash
mkdir subgraph-demo
cd subgraph-demo
npm init -y
npm install @langchain/langgraph
```

Add `"type": "module"` to `package.json` so Node.js can use ES module imports.

### Step 2: Create `child.js`

```js
import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

const ChildState = Annotation.Root({
  question: Annotation(),
  answer: Annotation(),
});

async function answerNode(state) {
  console.log("Child graph executed");

  return {
    answer: `Answer generated for: ${state.question}`,
  };
}

const childGraph = new StateGraph(ChildState)
  .addNode("answer", answerNode)
  .addEdge(START, "answer")
  .addEdge("answer", END)
  .compile();

export default childGraph;
```

### Step 3: Create `parent.js`

```js
import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

import childGraph from "./child.js";

const ParentState = Annotation.Root({
  question: Annotation(),
  answer: Annotation(),
});

const parentGraph = new StateGraph(ParentState)
  .addNode("child", childGraph)
  .addEdge(START, "child")
  .addEdge("child", END)
  .compile();

const result = await parentGraph.invoke({
  question: "What is LangGraph?",
  answer: "",
});

console.log(result);
```

### Step 4: Run

```bash
node parent.js
```

Expected result:

```text
Child graph executed

{
  question: 'What is LangGraph?',
  answer: 'Answer generated for: What is LangGraph?'
}
```

### Execution flow

```text
parentGraph.invoke(input)
        |
        v
    Parent graph
        |
        v
    Child graph node
        |
        v
    Child's answer node
        |
        v
    Child returns state updates
        |
        v
    Parent state is updated
        |
        v
       END
```

**Key point:** Compile the child graph, then register the compiled graph with `.addNode("child", childGraph)`.

---

## 6. Approach B — Different State Schemas

Use an adapter node when parent and child have different state interfaces.

### Parent state

```js
{
  userQuestion: "",
  finalAnswer: ""
}
```

### Child state

```js
{
  question: "",
  analysis: ""
}
```

### `child.js`

```js
import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

const ChildState = Annotation.Root({
  question: Annotation(),
  analysis: Annotation(),
});

async function analyzeQuestion(state) {
  return {
    analysis: `Analyzed question: ${state.question}`,
  };
}

const childGraph = new StateGraph(ChildState)
  .addNode("analyze", analyzeQuestion)
  .addEdge(START, "analyze")
  .addEdge("analyze", END)
  .compile();

export default childGraph;
```

### `parent.js`

```js
import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

import childGraph from "./child.js";

const ParentState = Annotation.Root({
  userQuestion: Annotation(),
  finalAnswer: Annotation(),
});

async function childAdapter(state) {
  // Map parent input fields to the child's input schema.
  const childResult = await childGraph.invoke({
    question: state.userQuestion,
    analysis: "",
  });

  // Map the child's output back to the parent state.
  return {
    finalAnswer: childResult.analysis,
  };
}

const parentGraph = new StateGraph(ParentState)
  .addNode("analysis", childAdapter)
  .addEdge(START, "analysis")
  .addEdge("analysis", END)
  .compile();

const result = await parentGraph.invoke({
  userQuestion: "What is AI Engineering?",
  finalAnswer: "",
});

console.log(result);
```

Expected result:

```js
{
  userQuestion: "What is AI Engineering?",
  finalAnswer: "Analyzed question: What is AI Engineering?"
}
```

### Adapter-node flow

```text
Parent state
    |
    v
Adapter reads userQuestion
    |
    v
Maps userQuestion -> question
    |
    v
Invokes child graph
    |
    v
Child returns analysis
    |
    v
Maps analysis -> finalAnswer
    |
    v
Parent state is updated
```

**Remember:** The adapter is an ordinary parent-graph node. It is not a special LangGraph class.

---

## 7. Important Things to Take Care Of

### 7.1 State schema compatibility

- Check which fields the child graph expects.
- Check which fields it returns.
- Use direct graph registration only when the state interfaces are compatible.
- Use an adapter when fields or data structures differ.
- Do not assume fields are automatically renamed or mapped.

### 7.2 State updates and reducers

A node usually returns only the fields it wants to update:

```js
async function answerNode(state) {
  return {
    answer: "Hello",
  };
}
```

For a normal state field, the default update behaviour replaces its previous value.

If multiple updates need to be combined, define an appropriate reducer. For example, to append array items:

```js
const State = Annotation.Root({
  results: Annotation({
    reducer: (current, update) => [...current, ...update],
    default: () => [],
  }),
});
```

For chat messages, consider `MessagesAnnotation` or the message-aware state utilities provided by LangGraph.

**Important:** Parallel branches that write to the same state key need a compatible reducer or another explicit state design. Otherwise, updates can conflict.

### 7.3 Compile the child graph

Typical pattern:

```js
const childGraph = new StateGraph(ChildState)
  .addNode("work", workNode)
  .addEdge(START, "work")
  .addEdge("work", END)
  .compile();
```

Then register the compiled child graph:

```js
parentBuilder.addNode("child", childGraph);
```

### 7.4 Separate responsibilities

Keep the parent focused on orchestration and each child focused on a clear task.

Example:

| Graph | Responsibility |
|---|---|
| Parent | Coordinates the overall workflow |
| Resume graph | Extracts and analyzes resume information |
| Interview graph | Generates interview questions |
| Evaluation graph | Evaluates answers |
| Feedback graph | Creates final feedback |

### 7.5 Prevent infinite loops

A conditional workflow may keep retrying if it never reaches a success condition.

Use a retry counter and a clear stopping condition:

```js
if (state.retryCount >= 3) {
  return "stop";
}

return "retry";
```

Make sure the graph actually increments the counter and that every route can eventually reach an exit.

### 7.6 Checkpointing and thread IDs

A parent graph can be compiled with a checkpointer:

```js
import {
  MemorySaver,
} from "@langchain/langgraph";

const checkpointer = new MemorySaver();

const app = parentGraph.compile({
  checkpointer,
});

const config = {
  configurable: {
    thread_id: "conversation-101",
  },
};

const result = await app.invoke(input, config);
```

Remember:

- Use a consistent thread ID when continuing the same conversation.
- Use separate thread IDs for separate conversations.
- `MemorySaver` is useful for local learning and testing; its data is in memory and is not durable across process restarts.
- Use a suitable persistent checkpointer for production.
- Understand parent/child checkpoint namespaces and persistence configuration when you need to inspect or resume nested execution.

### 7.7 Error handling

An API or LLM call inside a child graph can fail. Decide whether to retry, return a controlled failure, or stop the workflow.

Example:

```js
async function researchNode(state) {
  try {
    const response = await model.invoke(
      `Research ${state.topic}`
    );

    return {
      research: response.content,
      status: "success",
    };
  } catch (error) {
    console.error("Research node failed:", error);

    return {
      research: "",
      status: "failed",
    };
  }
}
```

Do not silently hide errors. In a real application, log useful details and route failures deliberately. Also distinguish a handled failure state from a successful result.

### 7.8 LLM cost and latency

- Avoid unnecessary LLM calls.
- Use ordinary JavaScript for deterministic tasks.
- Validate structured LLM output.
- Set sensible timeouts and retry limits.
- Use parallel execution only when tasks are independent.
- Consider caching repeated, safe-to-cache operations.

### 7.9 Human approval for sensitive actions

For actions such as sending emails, making payments, deleting files, or modifying important records, use authorization checks and human approval where appropriate.

A typical flow:

```text
Generate action
      |
      v
Request approval
      |
   +--+--+
   |     |
Approve Reject
   |     |
   v     v
Execute Stop
```

LangGraph's `interrupt()` can pause a workflow for human input. Use a checkpointer and thread ID, and design resumed nodes carefully because an interrupted node can be executed again when resumed. Avoid placing non-idempotent side effects before the interrupt in that node.

---

## 8. Checkpointing and Thread IDs

Checkpointing saves graph state so execution can be continued or inspected later.

Example:

```js
import { MemorySaver } from "@langchain/langgraph";

const app = parentGraph.compile({
  checkpointer: new MemorySaver(),
});

const config = {
  configurable: {
    thread_id: "research-101",
  },
};

const result = await app.invoke(input, config);
```

Useful distinction:

- **Checkpointer:** stores graph execution checkpoints, commonly scoped to a thread.
- **Store:** supports application memory that can be accessed across threads, using namespaces and keys.
- **Business database:** stores application records such as users, subscriptions, and transactions.

These solve related but different persistence problems.

---

## 9. Error Handling and Retries

Before adding retries, decide:

1. Which errors are temporary?
2. Which errors should not be retried?
3. What is the maximum retry count?
4. What should happen after retries are exhausted?
5. Could retrying repeat an external side effect?

For external actions, use idempotency keys or another protection against duplicate execution.

A useful workflow:

```text
Child task
    |
    v
Success?
  /   \
Yes   No
 |     |
 v     v
Next  Retry?
       |
    +--+--+
    |     |
   Yes    No
    |     |
    v     v
 Retry  Failure route
```

Use LangGraph retry policies where appropriate, or implement explicit retry state and routing when the workflow needs custom behaviour.

---

## 10. Parallel Execution and Reducers

Independent child workflows can run in parallel.

```text
             Parent
                |
          +-----+-----+
          |           |
          v           v
      Research     Analysis
          |           |
          +-----+-----+
                |
                v
              Final
```

If both branches write to the same state field, define a reducer that combines their updates. If they write to separate fields, the state design can be simpler.

Do not run tasks in parallel if one task depends on the output of another.

---

## 11. Subgraph vs Node vs Tool vs Multi-Agent

| Concept | Meaning |
|---|---|
| Node | One unit of work in a graph |
| Tool | A callable capability, often an external action |
| Subgraph | A complete smaller workflow used inside another graph |
| Agent | An LLM-driven component that chooses actions or steps |
| Multi-agent system | Multiple specialized agents coordinating or collaborating |

Example:

```text
Parent Graph
     |
     v
Research Subgraph
     |
     +---- Search Tool
     |
     +---- LLM Node
     |
     +---- Analysis Node
     |
     v
Return Research
```

A subgraph can contain an agent, tools, ordinary functions, or a mixture of them.

---

## 12. Recommended Project Structure

```text
ai-interview-agent/
│
├── src/
│   ├── graphs/
│   │   ├── parent.graph.js
│   │   └── state.js
│   │
│   ├── subgraphs/
│   │   ├── resume.graph.js
│   │   ├── interview.graph.js
│   │   ├── evaluation.graph.js
│   │   └── feedback.graph.js
│   │
│   ├── nodes/
│   │   ├── resume.nodes.js
│   │   └── interview.nodes.js
│   │
│   ├── tools/
│   │   └── resume.tools.js
│   │
│   ├── config/
│   │   └── model.js
│   │
│   └── server.js
│
├── .env
├── .gitignore
└── package.json
```

Keep state schemas, graph construction, nodes, tools, and model configuration organized. The exact structure can change with project size.

---

## 13. Debugging Checklist

When a subgraph does not behave as expected, check these items:

- [ ] Is the child graph compiled before being added to the parent?
- [ ] Is the child registered with the correct node name?
- [ ] Does the child receive every required input field?
- [ ] Are parent and child state schemas compatible?
- [ ] If schemas differ, is the adapter mapping correct?
- [ ] Does each node return the expected state updates?
- [ ] Do array or message fields need reducers?
- [ ] Can parallel branches write to the same field?
- [ ] Do all conditional routes have valid destinations?
- [ ] Can a loop run forever?
- [ ] Is a checkpointer configured when persistence or interrupts require one?
- [ ] Is the same thread ID used when continuing the same thread?
- [ ] Are API errors and LLM failures handled?
- [ ] Could a retry repeat an external side effect?
- [ ] Are sensitive actions protected by authorization and approval?

---

## 14. Practice Assignments

Complete these in order.

| Level | Assignment | Main learning |
|---|---|---|
| Beginner | Parent graph + child graph | Basic subgraph integration |
| Beginner | Shared state schemas | Direct child graph registration |
| Intermediate | Different state schemas | Adapter node and state mapping |
| Intermediate | Gemini inside a subgraph | LLM integration |
| Intermediate | Two independent child graphs | Parallel execution and reducers |
| Advanced | Resume analyzer | Modular workflow design |
| Advanced | AI interview agent | Multiple specialized subgraphs |
| Advanced | Approval-based email workflow | Interrupts and checkpointing |

### Suggested final project: AI Interview Agent

```text
                  PARENT GRAPH
                       |
                       v
                Interview Supervisor
                       |
          +------------+-------------+
          |            |             |
          v            v             v
     Resume Graph  Interview Graph  Evaluation Graph
          |            |             |
          +------------+-------------+
                       |
                       v
                 Feedback Graph
                       |
                       v
                      END
```

Possible responsibilities:

- Resume graph: extract skills, education, and experience.
- Interview graph: generate questions based on the resume.
- Evaluation graph: evaluate candidate answers against a rubric.
- Feedback graph: summarize strengths and improvement areas.

Start with deterministic mock nodes. Once the graph structure works, add LLM calls, tools, persistence, streaming, and human approval.

---

## 15. Quick Revision

Remember these points:

1. A subgraph is a compiled graph used as a node inside a parent graph.
2. Create and compile the child graph before registering it in the parent.
3. Compatible state schemas allow direct integration.
4. Different state schemas can be connected using an adapter node.
5. Nodes return state updates; reducers define how updates are combined.
6. Use a checkpointer and thread ID when persistence or interrupts require them.
7. Add retry limits and explicit failure routes.
8. Use parallel execution only for independent tasks.
9. A subgraph is a workflow structure, not automatically an AI agent.
10. Keep parent and child responsibilities clear.

### One-line memory trick

**Parent Graph = Orchestrator**  
**Child Graph = Specialized Workflow**  
**Adapter Node = Data Mapper**  
**State = Shared Workflow Data**  
**Checkpointer = Saved Execution State**

---

## Official Documentation

- [LangGraph.js — Subgraphs](https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs)
- [LangGraph.js — Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api)
- [LangGraph.js — Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)
- [LangGraph.js — Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)

> **Version note:** LangGraph APIs can evolve. Check the documentation for the version installed in your project before copying an example into production.
