# 知芽协作约定

收到出题、校对或扩充题库的任务时，先读 [题库指南](docs/题库指南.md) 和 [课程索引](docs/课程索引.md)。仅编辑 content/math/ 或 content/english/ 下对应的现有单元 JSON 数组，不创建脚本、依赖、媒体链接或新目录。一次只处理指定学科与范围。新课时、教材下册和判题规则的变动须先交维护者处理。

从最新 main 创建 content/ 开头的分支，以 Pull Request 提交。禁止直接推送 main、修改工作流、读取或提交账号和生产数据、操作服务器或发布。所有 GitHub 查询和操作使用 gh CLI，调用 API 使用 gh api。Vercel 操作用 vercel CLI。若 CLI 缺失、未登录或无法完成操作，说明原因并等用户决定。

Node.js 24 下运行 npm run content:check 和 npm test。修改旧题增加 version 并说明旧答案、新答案和依据。不得为通过检查而删测试或改校验逻辑。提交前检查差异范围，列出题量、星级、课时分布和独立复算结果。不能确认的题留在 PR 说明中，不发布猜测。
