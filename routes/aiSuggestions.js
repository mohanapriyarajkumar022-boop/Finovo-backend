import express from 'express';
import axios from 'axios';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Transaction from '../models/Transaction.js';
import { protect, tenantMiddleware } from '../middleware/authMiddleware.js';
import dotenv from 'dotenv';
dotenv.config();

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

// ✅ Helper: aggregate financial summary
async function getFinancialSummary(tenantId) {
  if (!tenantId) return { totalIncome: 0, totalExpense: 0, balance: 0, savingsRate: 0, hasData: false };
  
  const summaryData = await Transaction.aggregate([
    { $match: { tenantId } },
    { $group: { _id: "$type", total: { $sum: "$amount" } } }
  ]);
  const income = summaryData.find(item => item._id === 'income')?.total || 0;
  const expense = summaryData.find(item => item._id === 'expense')?.total || 0;
  return {
    totalIncome: income,
    totalExpense: expense,
    balance: income - expense,
    savingsRate: income > 0 ? (((income - expense) / income) * 100).toFixed(2) : 0,
    hasData: income > 0 || expense > 0
  };
}

async function getTopExpenseCategory(tenantId) {
  if (!tenantId) return "No expenses";
  const topCategory = await Transaction.aggregate([
    { $match: { tenantId, type: 'expense' }},
    { $group: { _id: "$category", total: { $sum: "$amount" }}},
    { $sort: { total: -1 }},
    { $limit: 1 }
  ]);
  return topCategory[0]?._id || "No expenses";
}

async function getRecentTransactions(tenantId, limit = 5) {
  if (!tenantId) return [];
  return await Transaction.find({ tenantId }).sort({ date: -1 }).limit(limit).lean();
}

async function getCategoryBreakdown(tenantId) {
  if (!tenantId) return [];
  return await Transaction.aggregate([
    { $match: { tenantId, type: 'expense' }},
    { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } }},
    { $sort: { total: -1 }},
    { $limit: 5 }
  ]);
}

// ✅ Non-blocking MCP tool call
async function callMCPToolSimple(toolName, args) {
  console.log(`      ↳ Calling MCP Tool: ${toolName} with args:`, args);
  return new Promise((resolve) => {
    const mcpScriptPath = join(__dirname, '../mcp-financial-advisor.js');
    const mcpProcess = spawn('node', [mcpScriptPath], { stdio: ['pipe', 'pipe', 'pipe'] });

    let stdout = '';
    let stderr = '';

    const timeout = setTimeout(() => {
      console.warn("      ↳ MCP call timed out, continuing without tool data.");
      try { mcpProcess.kill('SIGTERM'); } catch {}
      resolve(null);
    }, 5000);

    mcpProcess.stdout.on('data', (data) => { stdout += data.toString(); });
    mcpProcess.stderr.on('data', (data) => { stderr += data.toString(); });

    mcpProcess.on('close', () => {
      clearTimeout(timeout);
      if (stderr) console.warn("      ↳ MCP stderr:", stderr.substring(0, 120));
      if (!stdout) return resolve(null);
      try {
        const lines = stdout.split('\n').filter(line => line.trim());
        for (const line of lines) {
          try {
            const response = JSON.parse(line);
            if (response.result?.content?.[0]?.text) {
              return resolve(JSON.parse(response.result.content[0].text));
            }
          } catch {}
        }
        resolve(null);
      } catch {
        resolve(null);
      }
    });

    const request = JSON.stringify({
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: toolName, arguments: args },
      id: `mcp-call-${Date.now()}`
    });

    try {
      mcpProcess.stdin.write(request + '\n');
      mcpProcess.stdin.end();
    } catch {
      clearTimeout(timeout);
      resolve(null);
    }
  });
}

// ========================================================
// ✅ PUBLIC AI SUGGESTIONS ROUTE (NO AUTHENTICATION REQUIRED)
// ========================================================
router.get('/suggestions', async (req, res) => {
  console.log("\n--- ✅ AI Suggestions Route Hit (PUBLIC) ---");

  try {
    // Check if user is authenticated (optional)
    const tenantId = req.headers["tenant-id"] || req.headers["x-tenant-id"] || null;
    const isAuthenticated = !!tenantId;
    
    console.log(`      ↳ Authenticated: ${isAuthenticated}`);
    if (tenantId) {
      console.log(`      ↳ Processing suggestions for Tenant ID: ${tenantId}`);
    } else {
      console.log(`      ↳ Guest user - providing general advice`);
    }

    if (!DEEPSEEK_API_KEY) {
      console.error("❌ DEEPSEEK_API_KEY missing");
      return res.status(200).json(getFallbackSuggestions(false));
    }

    const summary = await getFinancialSummary(tenantId);
    const topCategory = await getTopExpenseCategory(tenantId);

    let newsHeadlines = '';
    console.log("      ↳ Fetching financial news for enhanced AI suggestions...");
    
    const newsData = await callMCPToolSimple('get_financial_news', { 
      category: 'personal-finance', 
      limit: 3,
      tenantId: tenantId || 'guest'
    });

    if (newsData?.articles?.length) {
      newsHeadlines = newsData.articles.map(a => `- ${a.title}`).join('\n');
      console.log("      ↳ ✅ News fetched successfully");
    }

    let context;
    if (summary.hasData && isAuthenticated) {
      console.log("      ↳ User has data. Building personalized context...");
      const recentTx = await getRecentTransactions(tenantId, 5);
      const breakdown = await getCategoryBreakdown(tenantId);

      const recentSummary = recentTx.map(tx =>
        `${tx.type}: $${tx.amount} - ${tx.category} (${new Date(tx.date).toLocaleDateString()})`
      ).join('\n');

      const categorySummary = breakdown.map(c =>
        `${c._id}: $${c.total} (${c.count} txns)`
      ).join('\n');

      context = `
You are an expert AI financial advisor. Analyze this user's financial data and return 3–5 JSON-formatted suggestions.

SUMMARY:
Income: $${summary.totalIncome}
Expenses: $${summary.totalExpense}
Balance: $${summary.balance}
Savings Rate: ${summary.savingsRate}%
Top Spending: ${topCategory}

CATEGORY BREAKDOWN:
${categorySummary}

RECENT TRANSACTIONS:
${recentSummary}

${newsHeadlines ? `CURRENT FINANCIAL NEWS:\n${newsHeadlines}` : ''}

Return the result strictly as a JSON object with the following structure:
{
  "suggestions": [
    { "title": "string", "description": "string", "type": "info|success|warning" }
  ]
}
Only respond in valid JSON format.
`;
    } else {
      console.log("      ↳ New user or guest. Generating starter advice...");
      context = `
You are a helpful financial assistant. The user is new or not logged in. Provide simple beginner finance advice.
${newsHeadlines ? `Include relevant news:\n${newsHeadlines}` : ''}

Return your answer strictly in JSON format like this:
{
  "suggestions": [
    { "title": "string", "description": "string", "type": "info" }
  ]
}
Do not include any text outside JSON. Provide 3-5 actionable suggestions.
`;
    }

    console.log("      ↳ Calling DeepSeek API...");
    const response = await axios.post('https://api.deepseek.com/chat/completions', {
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: context }],
      max_tokens: 1500,
      temperature: 0.7,
      response_format: { type: "json_object" }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      timeout: 30000
    });

    console.log("      ↳ ✅ DeepSeek response received");

    const aiResult = JSON.parse(response.data.choices[0].message.content);
    if (aiResult?.suggestions?.length) {
      console.log(`      ↳ ✅ ${aiResult.suggestions.length} AI suggestions generated.`);
      return res.status(200).json(aiResult);
    } else {
      console.log("      ↳ ⚠️ Invalid AI response, sending fallback.");
      return res.status(200).json(getFallbackSuggestions(summary.hasData));
    }

  } catch (error) {
    console.error("--- ❌ CRITICAL ERROR in suggestions route ---");
    console.error(error.message);

    if (error.response) {
      console.error("DeepSeek API Error:", error.response.status, error.response.data);
    }
    
    // Always return fallback suggestions instead of error
    const tenantId = req.headers["tenant-id"] || req.headers["x-tenant-id"] || null;
    let hasData = false;
    if (tenantId) {
      try {
        const summary = await getFinancialSummary(tenantId);
        hasData = summary.hasData;
      } catch {}
    }
    res.status(200).json(getFallbackSuggestions(hasData));
  }
});

// ========================================================
// ✅ AUTHENTICATED SUGGESTIONS ROUTE (WITH USER DATA)
// ========================================================
router.get('/suggestions-authenticated', protect, tenantMiddleware, async (req, res) => {
  // This route requires authentication and always uses user data
  // Redirect to main suggestions route with tenant header
  req.headers["tenant-id"] = req.tenantId;
  return router.handle(req, res);
});

// ✅ Fallback AI suggestions (local backup)
function getFallbackSuggestions(hasData) {
  return hasData
    ? {
        suggestions: [
          { type: "info", title: "Review Your Top Spending Category", description: "Analyze your highest spending area and cut back by 10–15%." },
          { type: "success", title: "Increase Savings Rate", description: "Try to save at least 20% of your income via automatic transfers." },
          { type: "info", title: "Track Your Expenses", description: "Continue recording transactions to unlock better insights." },
          { type: "warning", title: "Set Budget Limits", description: "Create spending limits for each category to stay on track." }
        ]
      }
    : {
        suggestions: [
          { type: "info", title: "Start Tracking Your Finances", description: "Add income and expenses to get personalized suggestions." },
          { type: "success", title: "Set Clear Financial Goals", description: "Start with small savings goals and long-term plans." },
          { type: "info", title: "Build an Emergency Fund", description: "Save $1,000 first, then aim for 3–6 months of expenses." },
          { type: "success", title: "Create a Budget", description: "Plan your monthly income and expenses to take control of your finances." }
        ]
      };
}

export default router;