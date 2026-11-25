# Model Context Protocol (MCP) -- Complete JavaScript Notes

> Beginner-friendly revision guide for understanding MCP, building an
> MCP server, connecting an MCP client, and creating an AI-powered Host
> with Express, LangChain, and OpenAI.

------------------------------------------------------------------------

## 1. What is MCP?

**MCP stands for Model Context Protocol.**

MCP is an open protocol that standardizes how AI applications connect to
external tools, data sources, and reusable prompts.

Imagine an AI assistant that needs to:

-   Read files.
-   Query a database.
-   Search GitHub.
-   Create GitHub issues.
-   Call external APIs.
-   Perform calculations.

Without a shared protocol, every AI application may need a different
custom integration for each service.

MCP provides a common way for an AI application to discover and
communicate with these capabilities.

### Simple definition

**MCP is a standard communication protocol between an AI application and
external capabilities such as tools, resources, and prompts.**

MCP does not make an AI model intelligent. The LLM reasons about the
user's request; MCP standardizes how the application discovers and
invokes external capabilities.

------------------------------------------------------------------------

## 2. Why do we need MCP?

Suppose you build three AI applications:

1.  AI coding assistant.
2.  AI research assistant.
3.  AI customer-support assistant.

All three need GitHub functionality.

Without MCP, you might implement a separate GitHub integration in each
application.

With MCP, you can build a GitHub MCP server and connect compatible hosts
to it.

``` text
AI Coding Assistant -----\
AI Research Assistant ----+---- GitHub MCP Server ---- GitHub API
AI Support Assistant -----/
```

Benefits:

-   Reusable integrations.
-   Standardized communication.
-   Separation between AI application and external service logic.
-   Easier connection to multiple services.
-   Tools can be discovered dynamically instead of being hard-coded into
    every host.

MCP does not automatically make every integration secure or reusable
without configuration. Authentication, permissions, and compatibility
still matter.

------------------------------------------------------------------------

## 3. MCP Architecture: Host, Client, and Server

There are three main architectural roles.

``` text
                  USER
                    |
                    v
          +--------------------+
          |      MCP HOST      |
          |                    |
          | User interface     |
          | LLM integration    |
          | Conversation logic |
          | Client management  |
          +--------------------+
                    |
                    v
          +--------------------+
          |     MCP CLIENT     |
          |                    |
          | Connects to server |
          | Sends MCP requests |
          | Receives responses |
          +--------------------+
                    |
              MCP Protocol
                    |
                    v
          +--------------------+
          |     MCP SERVER     |
          |                    |
          | Tools              |
          | Resources          |
          | Prompts            |
          +--------------------+
                    |
                    v
          External API / DB / Files
```

### 3.1 MCP Host

The **Host** is the complete AI application in which the user interacts
with the LLM.

Examples:

-   A custom AI assistant built with Node.js.
-   An AI desktop application.
-   An IDE with AI features.

Typical Host responsibilities:

-   Accept user input.
-   Manage the LLM.
-   Manage conversation history.
-   Create and manage MCP clients.
-   Discover server capabilities.
-   Decide how to handle tool calls.
-   Apply permissions and approval rules.
-   Return the final answer to the user.

### 3.2 MCP Client

The **Client** is a protocol component managed by the Host.

It communicates with one MCP server connection.

Typical Client responsibilities:

-   Connect to an MCP server.
-   Perform the initialization handshake.
-   Discover tools, resources, and prompts.
-   Send tool-call requests.
-   Read resources and retrieve prompts.
-   Receive server responses.

A Host can manage multiple MCP clients.

``` text
                  MCP HOST
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
      MCP Client  MCP Client  MCP Client
          |           |           |
          v           v           v
      GitHub       Database    Calculator
      Server       Server      Server
```

### 3.3 MCP Server

The **Server** exposes capabilities to MCP clients.

For example, a calculator server can expose:

-   `addNumbers`
-   `subtractNumbers`
-   `multiplyNumbers`

A GitHub server might expose repository search, issue creation, and file
operations.

The server executes the requested operation and returns a result. The
server itself does not need to contain an LLM.

### Remember

  Component      Main responsibility
  -------------- ---------------------------------------------
  Host           Owns the AI application and manages clients
  Client         Communicates with an MCP server
  Server         Exposes tools, resources, and prompts
  LLM            Understands requests and may select tools
  External API   Performs the external service operation

------------------------------------------------------------------------

## 4. Three capabilities an MCP Server can expose

MCP servers can expose three important building blocks.

### 4.1 Tools

Tools allow an AI application to request an action.

Examples:

``` text
addNumbers(a, b)
searchGitHub(query)
createIssue(owner, repo, title)
getWeather(city)
```

A tool normally has:

-   A name.
-   A description.
-   An input schema.
-   A handler that executes the operation.

Example:

``` javascript
server.registerTool(
  "addNumbers",
  {
    description: "Add two numbers",
    inputSchema: {
      a: z.number(),
      b: z.number()
    }
  },
  async ({ a, b }) => {
    return {
      content: [
        {
          type: "text",
          text: `Sum is ${a + b}`
        }
      ]
    };
  }
);
```

The schema describes the expected arguments. The handler performs the
operation.

### 4.2 Resources

Resources expose data to an MCP client.

Examples:

``` text
file://project/README.md
database://users
```

Think of resources as a standardized way to expose contextual data,
often for reading.

A resource is not the same as a tool:

-   Resource: provides data.
-   Tool: performs an operation.

### 4.3 Prompts

Prompts are reusable prompt templates exposed by a server.

Example:

``` text
code_review_prompt
bug_report_prompt
summarize_document_prompt
```

A client can discover a prompt and retrieve it with the required
arguments.

### Quick revision

  Capability   Purpose                     Example
  ------------ --------------------------- --------------------------
  Tools        Perform actions             Create an issue
  Resources    Expose data                 Read a file
  Prompts      Reusable prompt templates   Code review instructions

------------------------------------------------------------------------

## 5. Transport in MCP

Transport defines how the MCP Client and MCP Server exchange protocol
messages.

Two important transports are:

### 5.1 STDIO

STDIO is commonly used when a Host launches a local MCP server as a
child process.

``` text
MCP Host
   |
MCP Client
   |
STDIO Transport
   |
Child process: node mcp.js
   |
MCP Server
```

The communication channels are:

-   `stdin`: data sent to the server process.
-   `stdout`: protocol responses sent by the server process.
-   `stderr`: diagnostic logs.

Important:

-   Create the transport to configure the process and communication.
-   The server process is normally launched when the client connects
    using that transport.
-   Do not write ordinary logs to `stdout` in a stdio MCP server. Use
    `console.error()` for diagnostics.
-   Do not manually start the same server in another terminal when the
    Host is already configured to launch it.

### 5.2 Streamable HTTP

Streamable HTTP is used when an MCP server is accessed over a network.

``` text
AI Host
   |
MCP Client
   |
HTTP connection
   |
Remote MCP Server
   |
External service
```

Use it when the server is deployed remotely or shared across clients.

Do not confuse Streamable HTTP with the old HTTP+SSE transport. Follow
the current MCP SDK documentation for the transport supported by your
installed version.

------------------------------------------------------------------------

## 6. MCP Connection Lifecycle

A typical client connection follows this sequence:

``` text
1. Create MCP Client
        |
        v
2. Create Transport
        |
        v
3. client.connect(transport)
        |
        v
4. Transport starts/connects to server
        |
        v
5. Initialize Request
        |
        v
6. Initialize Response
        |
        v
7. Initialized Notification
        |
        v
8. Connection ready
        |
        v
9. Discover tools/resources/prompts
        |
        v
10. Call tools or read resources
        |
        v
11. Close connection
```

### 6.1 Initialization handshake

During initialization, the Client and Server exchange information such
as:

-   Supported protocol version.
-   Client information.
-   Server information.
-   Client capabilities.
-   Server capabilities.

The client sends an `initialize` request. The server responds with its
information and capabilities. The client then sends an initialized
notification.

The SDK handles these protocol messages. Usually, application code only
needs:

``` javascript
await client.connect(transport);
```

### 6.2 Capabilities

Capabilities tell the other side which protocol features are supported.

For example, a server may advertise support for tools, resources, or
prompts.

A capability declaration is not the same as a particular tool. A server
may support the tools capability and expose several individual tools.

------------------------------------------------------------------------

## 7. Calculator MCP Server -- Practical Example

We will use a calculator server to understand the entire workflow.

### 7.1 Project structure

``` text
mcp-calculator/
|
|-- mcp.js       # MCP Server
|-- index.js     # Host + MCP Client
|-- .env
|-- .gitignore
|-- package.json
```

### 7.2 Install dependencies

The MCP TypeScript SDK has had package-layout changes across versions.
The code below uses the split-package import style used in the learning
example.

Install compatible versions of the server and client packages, plus Zod:

``` bash
npm init -y
npm pkg set type=module
npm install @modelcontextprotocol/server @modelcontextprotocol/client zod
```

If your project instead uses the SDK v1 package layout, use
`@modelcontextprotocol/sdk` imports consistently on both server and
client. Do not mix imports from different SDK generations. Consult the
official SDK documentation for the version installed in your project.

### 7.3 Calculator MCP Server -- `mcp.js`

``` javascript
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";

const server = new McpServer({
  name: "calculator-server",
  version: "1.0.0"
});

// ADD TOOL
server.registerTool(
  "addNumbers",
  {
    description: "Add two numbers",
    inputSchema: {
      a: z.number(),
      b: z.number()
    }
  },
  async ({ a, b }) => ({
    content: [
      {
        type: "text",
        text: `Sum is ${a + b}`
      }
    ]
  })
);

// SUBTRACT TOOL
server.registerTool(
  "subtractNumbers",
  {
    description: "Subtract the second number from the first number",
    inputSchema: {
      a: z.number(),
      b: z.number()
    }
  },
  async ({ a, b }) => ({
    content: [
      {
        type: "text",
        text: `Difference is ${a - b}`
      }
    ]
  })
);

// MULTIPLY TOOL
server.registerTool(
  "multiplyNumbers",
  {
    description: "Multiply two numbers",
    inputSchema: {
      a: z.number(),
      b: z.number()
    }
  },
  async ({ a, b }) => ({
    content: [
      {
        type: "text",
        text: `Product is ${a * b}`
      }
    ]
  })
);

async function main() {
  const transport = new StdioServerTransport();

  await server.connect(transport);

  // Use stderr for logs in a stdio server.
  console.error("Calculator MCP Server running");
}

main().catch(error => {
  console.error("Server error:", error);
  process.exit(1);
});
```

### What happens in the server?

1.  Create an MCP server.
2.  Register tools.
3.  Each tool has a name, description, input schema, and handler.
4.  Create a stdio server transport.
5.  Connect the server to the transport.
6.  Wait for requests from the MCP client.

The server does not decide which tool the LLM should call. It exposes
tools and executes valid requests.

------------------------------------------------------------------------

## 8. MCP Client -- Connection and Tool Execution

This is a small client without an LLM. It helps isolate and understand
MCP communication before adding AI.

### `client-test.js`

``` javascript
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({
  name: "calculator-client",
  version: "1.0.0"
});

const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["mcp.js"]
});

async function main() {
  try {
    // 1. Connect to the MCP server.
    await client.connect(transport);
    console.log("Connected to calculator server");

    // 2. Discover tools.
    const { tools } = await client.listTools();

    console.log(
      "Available tools:",
      tools.map(tool => tool.name)
    );

    // 3. Call a tool.
    const result = await client.callTool({
      name: "addNumbers",
      arguments: {
        a: 3,
        b: 5
      }
    });

    // 4. Read the result.
    console.log("Tool result:", result.content);

  } catch (error) {
    console.error("Client error:", error);
  } finally {
    // 5. Close connection.
    await client.close();
  }
}

main();
```

Run:

``` bash
node client-test.js
```

Expected result includes:

``` text
Connected to calculator server
Available tools: [ 'addNumbers', 'subtractNumbers', 'multiplyNumbers' ]
Tool result: [ { type: 'text', text: 'Sum is 8' } ]
```

### Important Client methods

  Method                         Purpose
  ------------------------------ ---------------------------------
  `new Client()`                 Create the client
  `new StdioClientTransport()`   Configure local stdio transport
  `client.connect(transport)`    Start/connect and initialize
  `client.listTools()`           Discover tools
  `client.callTool()`            Request execution of a tool
  `client.listResources()`       Discover resources
  `client.readResource()`        Read a resource
  `client.listPrompts()`         Discover prompts
  `client.getPrompt()`           Retrieve a prompt
  `client.close()`               Close connection and clean up

Exact import paths and available methods can vary by SDK version.

------------------------------------------------------------------------

## 9. MCP Host + LangChain + OpenAI + Express

Now we add an LLM and an HTTP API.

The Host will:

1.  Accept a user message through Express.
2.  Send the message and available tools to OpenAI through LangChain.
3.  Receive the model response.
4.  If the model requests a tool, call the MCP server.
5.  Convert the MCP result into a LangChain `ToolMessage`.
6.  Send the conversation history back to the model.
7.  Return the final response.

### Architecture

``` text
              HTTP Client / Frontend
                       |
                       v
                 Express API
                       |
                       v
                  MCP HOST
                       |
             +---------+---------+
             |                   |
             v                   v
          ChatOpenAI          MCP Client
             |                   |
             | tool call         | tools/call
             v                   v
          AIMessage           MCP Server
                                 |
                                 v
                            Calculator
                                 |
                                 v
                             Tool Result
                                 |
                                 v
                             ToolMessage
                                 |
                                 v
                             ChatOpenAI
                                 |
                                 v
                           Final AI Answer
```

### 9.1 Install dependencies

``` bash
npm install express dotenv
npm install @langchain/openai @langchain/core
npm install @modelcontextprotocol/client
```

Also install a compatible Zod version if your server uses it.

### 9.2 `.env`

``` env
OPENAI_API_KEY=your_openai_api_key
```

Add `.env` to `.gitignore`:

``` gitignore
node_modules
.env
```

### 9.3 Host code -- `index.js`

This follows the LangChain style used in the learning example:

``` javascript
import express from "express";
import dotenv from "dotenv";

dotenv.config();

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

import { ChatOpenAI } from "@langchain/openai";
import { ToolMessage } from "@langchain/core/messages";

const app = express();

app.use(express.json());

// 1. Create MCP Client
const client = new Client({
  name: "calculator-host",
  version: "1.0.0"
});

// 2. Create OpenAI model
const ai = new ChatOpenAI({
  model: "gpt-4o-mini",
  temperature: 0
});

// This will hold the model with discovered MCP tools.
let modelWithTools;

// 3. Connect to MCP Server and discover tools
const start = async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["mcp.js"]
  });

  await client.connect(transport);

  console.log("Connected to MCP Server");

  const { tools } = await client.listTools();

  console.log(
    "Available tools:",
    tools.map(tool => tool.name)
  );

  // 4. Convert MCP tool definitions into LangChain tool definitions.
  modelWithTools = ai.bindTools(
    tools.map(tool => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.inputSchema
      }
    }))
  );

  console.log("MCP Host is ready");
};

// 5. Chat function
const chat = async (userMessage) => {
  // Start a conversation for this request.
  const messages = [
    {
      role: "human",
      content: userMessage
    }
  ];

  // First LLM call.
  let response = await modelWithTools.invoke(messages);

  // Continue while the model requests tools.
  let iterations = 0;

  while (response.tool_calls?.length && iterations < 5) {
    iterations++;

    // Preserve the complete AIMessage, including tool calls.
    messages.push(response);

    // Execute each requested tool.
    for (const toolCall of response.tool_calls) {
      console.log("Selected tool:", toolCall.name);
      console.log("Arguments:", toolCall.args);

      const result = await client.callTool({
        name: toolCall.name,
        arguments: toolCall.args
      });

      if (result.isError) {
        throw new Error(
          result.content
            ?.map(item => item.text ?? "")
            .join("\n") || "MCP tool execution failed"
        );
      }

      // Convert MCP content blocks into text for this example.
      const toolOutput = result.content
        ?.map(item => item.text ?? "")
        .join("\n") ?? "";

      // Add the tool result with the matching tool-call ID.
      messages.push(
        new ToolMessage({
          content: toolOutput,
          tool_call_id: toolCall.id
        })
      );
    }

    // Send the complete conversation back to the LLM.
    response = await modelWithTools.invoke(messages);
  }

  return response.content;
};

// 6. Express endpoint
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: "A non-empty message is required"
      });
    }

    const response = await chat(message);

    return res.json({
      success: true,
      response
    });

  } catch (error) {
    console.error("Chat error:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 7. Start MCP connection before accepting HTTP requests.
const PORT = 3000;

start()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(async error => {
    console.error("MCP startup failed:", error);
    await client.close().catch(() => {});
    process.exit(1);
  });
```

### Important note about SDK versions

The import style above follows the split-package style used in the
learning example. The official MCP TypeScript SDK also has a v1 package
layout based on `@modelcontextprotocol/sdk`.

Use imports that match the exact packages and versions installed in your
project. Do not mix v1 and v2 import examples.

------------------------------------------------------------------------

## 10. Understand the AI Tool-Calling Cycle

This is one of the most important concepts in MCP + Agentic AI.

Suppose the user asks:

``` text
What is 3 + 5?
```

### Step 1: Send user message to the LLM

``` javascript
const messages = [
  {
    role: "human",
    content: "What is 3 + 5?"
  }
];

let response = await modelWithTools.invoke(messages);
```

### Step 2: LLM returns an AIMessage containing a tool call

Conceptually:

``` javascript
AIMessage {
  content: "",
  tool_calls: [
    {
      name: "addNumbers",
      args: {
        a: 3,
        b: 5
      },
      id: "call_123"
    }
  ]
}
```

The LLM has requested a tool call. It has not executed your JavaScript
tool handler.

### Step 3: Preserve the AIMessage

``` javascript
messages.push(response);
```

Why?

The AIMessage contains the tool-call request. The next model call needs
to know which tool it requested and the corresponding call ID.

Do not replace it with only `response.content`. The content can be empty
when the model requests a tool.

### Step 4: Execute the MCP tool

``` javascript
const result = await client.callTool({
  name: toolCall.name,
  arguments: toolCall.args
});
```

The MCP client sends a tool-call request to the MCP server.

The calculator server executes the registered handler and returns a
result.

Conceptually:

``` javascript
{
  content: [
    {
      type: "text",
      text: "Sum is 8"
    }
  ]
}
```

### Step 5: Add the ToolMessage

``` javascript
messages.push(
  new ToolMessage({
    content: result.content
      .map(item => item.text ?? "")
      .join("\n"),
    tool_call_id: toolCall.id
  })
);
```

A `ToolMessage` represents the result of a tool call in LangChain's
conversation history.

#### Why is `tool_call_id` important?

The AI requested a tool call with:

``` javascript
{
  name: "addNumbers",
  id: "call_123"
}
```

The corresponding result must refer to that same ID:

``` javascript
new ToolMessage({
  content: "Sum is 8",
  tool_call_id: "call_123"
});
```

This associates the result with the correct tool request, especially
when multiple tools are called.

### Step 6: Send the complete messages again

``` javascript
response = await modelWithTools.invoke(messages);
```

Yes, send the complete conversation history for that tool-calling turn.

Conceptually, the history is:

``` text
HumanMessage:
What is 3 + 5?

AIMessage:
Call addNumbers with a=3 and b=5.

ToolMessage:
Sum is 8.
```

The model now sees the tool result and can produce a final answer.

### Step 7: Final answer

``` text
AIMessage:
The answer is 8.
```

Then:

``` javascript
return response.content;
```

### Message classes

  Message          Meaning
  ---------------- ------------------------------------------------
  `HumanMessage`   User's input
  `AIMessage`      Model response, possibly containing tool calls
  `ToolMessage`    Result returned by a tool

### Very important distinction

-   `client.callTool()` actually sends the MCP request and executes the
    server-side handler.
-   `ToolMessage` does not execute a tool. It adds the tool result to
    the LLM conversation.
-   `AIMessage` preserves what the model said, including its tool-call
    information.

------------------------------------------------------------------------

## 11. Why do we use a while loop?

``` javascript
while (response.tool_calls?.length) {
  // Execute tools
  // Add ToolMessages
  // Ask the LLM again
}
```

Because the model may need multiple tool calls to complete one request.

Example:

``` text
User:
Add 10 and 20, then multiply the result by 2.
```

Possible workflow:

``` text
LLM
 |
 | addNumbers(10, 20)
 v
MCP Server
 |
 | Result: 30
 v
ToolMessage
 |
 v
LLM
 |
 | multiplyNumbers(30, 2)
 v
MCP Server
 |
 | Result: 60
 v
ToolMessage
 |
 v
LLM
 |
 v
Final answer: 60
```

The loop ends when the model returns a response without more tool calls.

Always use a maximum iteration limit to prevent an unbounded
tool-calling loop.

------------------------------------------------------------------------

## 12. Why do we send complete messages again?

Suppose you send only the ToolMessage:

``` javascript
await modelWithTools.invoke([
  new ToolMessage({
    content: "Sum is 8",
    tool_call_id: "call_123"
  })
]);
```

This is not the correct complete tool-calling conversation. The model
also needs the preceding assistant tool-call message and the user's
request.

The correct history is:

``` javascript
[
  new HumanMessage("What is 3 + 5?"),

  response, // AIMessage containing tool call

  new ToolMessage({
    content: "Sum is 8",
    tool_call_id: response.tool_calls[0].id
  })
]
```

Then invoke the model with the full history.

### Does the entire history have to be sent every time?

For a normal stateless model invocation, yes: send the conversation
context needed for that turn.

For long-running applications, you can manage conversation history with
a session ID and a persistence layer. You can also summarize or trim
older history carefully.

Do not remove the assistant tool-call message or its matching tool
result from an unfinished tool-calling turn.

------------------------------------------------------------------------

## 13. MCP Connection vs AI Tool Execution

These are two different workflows.

### A. Connection workflow

Usually happens when the Host starts:

``` text
Create Client
    |
    v
Create Transport
    |
    v
client.connect()
    |
    v
Initialization handshake
    |
    v
Connection ready
    |
    v
client.listTools()
```

### B. Tool execution workflow

Happens when the user requests an operation:

``` text
User message
    |
    v
LLM
    |
    v
LLM requests a tool
    |
    v
Host receives tool call
    |
    v
client.callTool()
    |
    v
MCP Server executes handler
    |
    v
Tool result
    |
    v
ToolMessage
    |
    v
LLM receives complete messages
    |
    v
Final answer
```

**Remember:** You normally connect once and reuse the connected client
for multiple requests. Do not create a new server process and reconnect
for every tool call unless your architecture specifically requires it.

------------------------------------------------------------------------

## 14. Testing with Express and Postman

Start your Host:

``` bash
node index.js
```

Send a POST request:

``` http
POST http://localhost:3000/chat
Content-Type: application/json
```

Body:

``` json
{
  "message": "What is 3 + 5?"
}
```

Expected response:

``` json
{
  "success": true,
  "response": "The answer is 8."
}
```

The exact wording can vary.

Another test:

``` json
{
  "message": "Multiply 10 by 5"
}
```

Expected answer:

``` text
The answer is 50.
```

------------------------------------------------------------------------

## 15. Multiple MCP Servers in One Host

One Host can manage multiple MCP clients.

Example:

``` text
                    AI HOST
                       |
                 ChatOpenAI
                       |
             +---------+---------+
             |         |         |
             v         v         v
         GitHub     Calculator  Database
         Client       Client     Client
             |         |         |
             v         v         v
         GitHub     Calculator  PostgreSQL
         Server       Server      Server
```

Possible tools:

``` text
GitHub:
- searchRepositories
- createIssue
- readFile

Calculator:
- addNumbers
- subtractNumbers
- multiplyNumbers

Database:
- getUser
- getOrders
- searchProducts
```

The Host can collect tool definitions from each connected server and
provide the available tools to the LLM.

Be careful to avoid tool-name collisions when combining tools from
multiple servers. Use unique names or a namespacing strategy.

------------------------------------------------------------------------

## 16. MCP vs Normal Function Calling

  -----------------------------------------------------------------------
  Function Calling                    MCP
  ----------------------------------- -----------------------------------
  Lets a model request a function     Standardizes communication with
  call                                external capabilities

  The application provides function   MCP server exposes capabilities
  definitions                         

  Application executes the requested  MCP client sends the request to the
  function                            server

  Often implemented inside one        Can make integrations reusable
  application                         across compatible hosts
  -----------------------------------------------------------------------

They are not competitors.

A common architecture is:

``` text
LLM Function Calling
       |
       v
MCP Host
       |
       v
MCP Client
       |
       v
MCP Server
       |
       v
External API
```

The LLM uses function/tool calling to request an operation. The Host
maps that request to an MCP tool call.

------------------------------------------------------------------------

## 17. Important Security Considerations

MCP tools can perform real actions, so treat them as privileged
operations.

1.  Never expose API keys or access tokens to the LLM.
2.  Keep credentials in environment variables or a secure secret
    manager.
3.  Give each server only the permissions it needs.
4.  Validate tool arguments on the server.
5.  Restrict file access to approved directories.
6.  Do not execute arbitrary shell commands generated by an LLM.
7.  Require approval for sensitive actions such as deleting data,
    sending money, or pushing code.
8.  Apply authentication and authorization to remote MCP servers.
9.  Handle timeouts and tool errors.
10. Log important operations without logging secrets.
11. Limit the number of tool-calling iterations.
12. Treat tool output as untrusted data; do not blindly follow
    instructions found inside it.

A Host should enforce permissions and approval rules rather than relying
only on the LLM to behave safely.

------------------------------------------------------------------------

## 18. Common Mistakes and Troubleshooting

### Mistake 1: Thinking Client creation connects to the server

Incorrect assumption:

``` javascript
const client = new Client({
  name: "client",
  version: "1.0.0"
});
```

This only creates the client object.

Actual connection:

``` javascript
await client.connect(transport);
```

### Mistake 2: Thinking transport creation launches the server

Transport configuration alone does not normally launch the child
process. The process is launched as part of connecting the client to the
stdio transport.

### Mistake 3: Using `console.log()` in a stdio MCP server

Avoid writing normal logs to stdout. Stdout carries protocol messages.

Use:

``` javascript
console.error("Server started");
```

### Mistake 4: Printing a tool result but not sending it to the LLM

This is incomplete:

``` javascript
console.log(result.content);
```

You must add a corresponding ToolMessage and invoke the model again if
you want the LLM to generate a final response.

### Mistake 5: Saving only `response.content`

When the model requests a tool, `response.content` may be empty.
Preserve the complete AIMessage:

``` javascript
messages.push(response);
```

### Mistake 6: Missing `tool_call_id`

The ToolMessage must reference the matching assistant tool call:

``` javascript
new ToolMessage({
  content: "Sum is 8",
  tool_call_id: toolCall.id
});
```

### Mistake 7: Reconnecting for every user message

Normally, connect once when the Host starts and reuse the client.

### Mistake 8: Mixing SDK versions

Imports from different SDK generations may not work together. Check
installed package versions and follow the matching documentation.

### Mistake 9: Assuming every tool result is plain text

MCP results can contain different content block types. The calculator
example returns text, but other servers may return images or structured
content. Handle the result types appropriate to your application.

------------------------------------------------------------------------

## 19. Revision Questions

Try answering these without looking at the notes.

1.  What is MCP?
2.  What is the difference between Host, Client, and Server?
3.  Does an MCP server need an LLM?
4.  What are Tools, Resources, and Prompts?
5.  What is Transport?
6.  What is the difference between STDIO and Streamable HTTP?
7.  What happens inside `client.connect(transport)`?
8.  What is the initialization handshake?
9.  What does `client.listTools()` do?
10. What does `client.callTool()` do?
11. Why do we use `AIMessage`?
12. Why do we use `ToolMessage`?
13. Why is `tool_call_id` important?
14. Why do we send the complete message history to the LLM again?
15. Why do we use a while loop for tool calling?
16. Can one Host connect to multiple MCP servers?
17. Does MCP itself decide which tool to call?
18. What is the difference between function calling and MCP?
19. Why should stdio server logs go to stderr?
20. Why is user approval important for sensitive operations?

------------------------------------------------------------------------

## 20. Practical Learning Roadmap

Follow this order:

  Stage   Topic                 Practice
  ------- --------------------- --------------------------------------
  1       MCP fundamentals      Understand Host, Client, Server
  2       MCP Server            Build calculator server
  3       MCP Tools             Add, subtract, multiply
  4       MCP Client            Connect and list tools
  5       MCP tool execution    Call calculator tools
  6       MCP Host              Connect OpenAI with MCP
  7       LangChain messages    Understand AIMessage and ToolMessage
  8       Express integration   Expose `/chat` endpoint
  9       Multiple servers      Connect GitHub and Calculator
  10      Remote MCP            Learn Streamable HTTP
  11      Security              Authentication and authorization
  12      Production            Error handling, logging, approvals

### Suggested practical projects

**Project 1: AI Calculator**

-   Calculator MCP server.
-   OpenAI-powered Host.
-   Multiple calculator tools.
-   Express API.

**Project 2: AI GitHub Assistant**

-   Search repositories.
-   Read files.
-   Create issues.
-   Create pull requests.
-   Add permission checks and approvals.

**Project 3: Multi-MCP Agent**

-   GitHub MCP server.
-   PostgreSQL MCP server.
-   Calculator MCP server.
-   One Host managing all clients.

------------------------------------------------------------------------

## 21. Official Documentation

Use official documentation when checking protocol details and SDK
changes.

-   MCP documentation: https://modelcontextprotocol.io/docs
-   MCP architecture:
    https://modelcontextprotocol.io/docs/learn/architecture
-   MCP specification: https://modelcontextprotocol.io/specification
-   Official TypeScript SDK:
    https://github.com/modelcontextprotocol/typescript-sdk
-   MCP Inspector: https://github.com/modelcontextprotocol/inspector
-   LangChain JS documentation:
    https://docs.langchain.com/oss/javascript/langchain/overview
-   OpenAI API documentation: https://developers.openai.com/api/docs/

------------------------------------------------------------------------

## 22. One-Page Summary -- Remember This

### MCP architecture

``` text
HOST
 |
 | Manages
 v
CLIENT
 |
 | MCP Protocol
 v
SERVER
 |
 | Exposes
 v
TOOLS / RESOURCES / PROMPTS
 |
 v
External API / Database / Files
```

### Connection

``` javascript
const client = new Client({
  name: "my-host",
  version: "1.0.0"
});

const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["mcp.js"]
});

await client.connect(transport);
```

### Tool discovery

``` javascript
const { tools } = await client.listTools();
```

### Tool execution

``` javascript
const result = await client.callTool({
  name: "addNumbers",
  arguments: {
    a: 3,
    b: 5
  }
});
```

### AI tool-calling cycle

``` javascript
// 1. Ask the model.
let response = await modelWithTools.invoke(messages);

// 2. Preserve the AI tool-call message.
messages.push(response);

// 3. Execute the MCP tool.
const result = await client.callTool({
  name: toolCall.name,
  arguments: toolCall.args
});

// 4. Add the tool result.
messages.push(
  new ToolMessage({
    content: "Sum is 8",
    tool_call_id: toolCall.id
  })
);

// 5. Ask the model again with complete history.
response = await modelWithTools.invoke(messages);

// 6. Return the final answer.
return response.content;
```

### Final concept to remember

**MCP standardizes how an AI application discovers and communicates with
external capabilities.**

-   Host manages the AI application.
-   Client manages the MCP connection.
-   Server exposes capabilities.
-   LLM decides which tool may help.
-   Client sends the tool request.
-   Server executes the handler.
-   ToolMessage returns the result to the model's conversation.

If you understand this complete cycle, you understand the foundation of
MCP integration in Agentic AI applications.
