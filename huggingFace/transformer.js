import { pipeline } from "@huggingface/transformers";


import express from "express"

const app =express()

const classifier = await pipeline(
    "sentiment-analysis",
    "Xenova/distilbert-base-uncased-finetuned-sst-2-english"
);

const result = await classifier("I hate AI engineering!");

console.log(result);

app.listen(3000,()=>{
    console.log("running port 3000")
})