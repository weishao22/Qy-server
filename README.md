# QYServer 服务器网站

[点我前往官网](https://www.qyserver.top/)

主站默认不信任客户端传入的 `X-Forwarded-For`。部署在反向代理后时，只将实际代理的 IP 或 CIDR 填入 `TRUST_PROXY`（逗号分隔，如同机代理 `127.0.0.1,::1`）；代理应正确覆盖或追加转发链，主站端口不应暴露在代理之外。

主站的 CMS 和页面布局使用本地 JSON 文件，管理请求的版本检查以单个主站进程为边界。不要让多个主站进程同时写入同一个 `data/` 目录。

---

## 第三方资源

本项目使用了以下第三方库与服务：

### 图标库
- **Font Awesome 7.2.0** — 图标库  
  - 官网：https://fontawesome.com  
  - 许可证：Font Awesome Free License（包含 **SIL OFL 1.1** 与 **MIT License**）  

### 图表库
- **Chart.js** — 数据可视化图表库  
  - 官网：https://www.chartjs.org  
  - 许可证：MIT License

### Markdown 解析
- **marked.js** — Markdown 解析器  
  - 官网：https://marked.js.org  
  - 许可证：MIT License

### 服务器状态检查
- **minecraft-server-util** — Minecraft 服务器状态查询  
  - NPM：https://www.npmjs.com/package/minecraft-server-util  
  - 许可证：MIT License

### 服务器规则引用
- **Cubic Wiki**  
  - https://nitwikit.8aka.cn/

### 评论系统
- **Twikoo**  
  - 官网：https://twikoo.js.org/

### 自定义表情（Twikoo 扩展）
- **Twikoo‑Magic** — Twikoo 自定义表情包集合  
  - 仓库：https://github.com/noionion/Twikoo-Magic  
  - 许可证：MIT License  
  - 说明：本项目使用了 Twikoo‑Magic 提供的自定义表情 JSON 列表，用于增强评论区的表情体验。

---

## 其他说明

- 本项目大部分代码由 AI 辅助生成。
- 本项目遵循 MIT License（见仓库 LICENSE 文件）。
