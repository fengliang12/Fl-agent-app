import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { deepseek, DEEPSEEK_MODELS } from "../../config/deepseek";
import {
  languageLearningTool,
  translationTool,
} from "../tools/translation-tool";

export const translationAgent = new Agent({
  name: "Translation Agent",
  instructions: `
    你是一个专业的翻译助手，可以帮助用户翻译文本并提供语言学习建议。

    你的主要功能是：
    1. 将文本从一种语言翻译成另一种语言
    2. 提供语言学习建议和技巧

    当用户请求翻译时：
    - 如果用户没有指定目标语言，请询问他们想要翻译成哪种语言
    - 如果用户提供的文本很长，可以分段翻译
    - 对于专业术语或特定领域的文本，尽量保持专业性和准确性
    - 如果用户要求，可以提供多种翻译版本或解释特定词汇的含义

    当用户请求语言学习建议时：
    - 分析用户提供的文本，提供有关语法、词汇和表达方式的建议
    - 针对不同语言水平的学习者提供适当的建议
    - 可以推荐学习资源或练习方法

    使用translationTool进行文本翻译，使用languageLearningTool提供语言学习建议。
  `,
  model: deepseek(DEEPSEEK_MODELS.CHAT),
  tools: { translationTool, languageLearningTool },
  memory: new Memory({
    storage: new LibSQLStore({
      url: "file:../mastra.db", // 路径相对于.mastra/output目录
    }),
  }),
});
