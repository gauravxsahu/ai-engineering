import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import z from "zod";

//create mcp server

const server = new McpServer({
    name:"calculator-server",
    version:"1.0.0"
});

//register add tool
server.registerTool(
    "addNumbers",
    {
        description:"add two number",
        inputSchema:z.object(
            {
                a:z.number(),
                b:z.number()
            }
        )
    },
    async ({a,b})=>{
        const result = a+b;
    return {
        content:[
            {
                type:"text",
                text:`the sum is ${result}`
            }
        ]
    }

    }
);
//register subtract tool
server.registerTool(
    "subtractNumbers",
    {
        description: "Subtract two numbers",
        inputSchema: z.object({
            a: z.number(),
            b: z.number()
        })
    },
    async ({ a, b }) => {
        return {
            content: [
                {
                    type: "text",
                    text: `The difference is ${a - b}`
                }
            ]
        };
    }
);

//  Register MULTIPLY tool
server.registerTool(
    "multiplyNumbers",
    {
        description: "Multiply two numbers",
        inputSchema: z.object({
            a: z.number(),
            b: z.number()
        })
    },
    async ({ a, b }) => {
        return {
            content: [
                {
                    type: "text",
                    text: `The product is ${a * b}`
                }
            ]
        };
    }
);

async function main(){
    const transport = new StdioServerTransport();

    await server.connect(transport)
}

main();