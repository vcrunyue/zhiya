# 知芽协作约定

## 项目维护

按项目所有者授权，维护者可直接提交到 main、维护应用代码和工作流、操作服务器并发布。提交前检查改动范围，运行相关测试。不得将密钥、账号密码或家庭学习记录提交到仓库。

GitHub 查询和操作统一使用 gh CLI，调用 API 使用 gh api。Vercel 查询和操作统一使用 vercel CLI，调用 API 使用 vercel api。若 CLI 缺失、未登录或无法完成操作，说明原因并等用户决定。

## Antigravity 题库协作

以下规则仅适用于委托 Antigravity 出题、校对或扩充题库的任务。

- 先读 [题库指南](docs/题库指南.md) 和 [课程索引](docs/课程索引.md)。只编辑指定学科和范围内 content/math/ 或 content/english/ 的现有单元 JSON 数组。新课时、教材下册和判题规则变动交维护者处理。
- 从最新 main 创建 content/ 开头的分支，以 Pull Request 提交。题库协作不涉及直接推送 main、修改工作流、访问账号或生产数据、操作服务器及发布。
- 在 Node.js 24 下运行 npm run content:check 和 npm test。修改旧题时增加 version，说明旧答案、新答案和依据。保留测试与校验逻辑。
- 提交前核对改动范围，列出题量、星级、课时分布和独立复算结果。不能确认的题留在 PR 说明中，不发布猜测。
