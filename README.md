# 同行业招聘情报看板

面向招聘团队的同行业公司招聘情报查询网页，包含公司看板、公司详情、关键词搜索、人才地图、模拟数据源状态和报告导出预览。

## 运行方式

```bash
npm install
npm run dev
```

启动后打开终端中显示的本地地址。

## Vercel 部署方式

项目已调整为 Vercel 原生支持的 Next.js 结构：

- 页面入口：`app/page.tsx`
- 全局样式：`app/globals.css`
- 业务组件与数据：`src/`
- Vercel 配置：`vercel.json`

### 方式一：通过 Vercel 网页导入

1. 将项目上传到 GitHub/GitLab/Bitbucket。
2. 在 Vercel 新建项目并导入仓库。
3. Framework Preset 选择 `Next.js`。
4. Build Command 使用 `npm run build`。
5. 点击 Deploy，部署成功后会获得一个公开访问网址。

### 方式二：通过 Vercel CLI

```bash
npm install
npm install -g vercel
vercel login
vercel --prod
```

CLI 部署成功后会输出公开访问网址。

## 未来 API 预留

项目已在 `src/services/api.ts` 中预留这些接口路径：

- `/api/companies`
- `/api/jobs`
- `/api/news`
- `/api/talent-map`

当前页面使用 `src/data/mockData.ts` 中的模拟数据，后续可以把服务层替换为真实请求。
