# 参与链脉

在 [观察台](docs/index.html) 找到一个读数，尝试用独立程序复算。如果遇到不一致，请附上情境、日序、窗口、样本和预期分母。以公开样本复现即可，避免上传真实资料。

## 开发路径

1. 先看 [产品与验收](docs/product.md)，复现目标行为。小修复给出一个能失败的例子。改变计算口径或协议时，写明旧行为、使用者可见的变化与兼容影响。
2. 拓扑、角色、假设和事件维护在 [examples](examples/)。先核对链、父节点、层级、主体和日期。引用事件按发布时间排列，最后一条审核状态应与当前假设一致。合成行情的涨跌单位为基点，成交金额使用示意单位。
3. 修改页面时，计算写在 [model.js](docs/showcase/model.js)，链接参数写在 [route.js](docs/showcase/route.js)，图表和各业务页独立维护。用原生元素展示读数，保留键盘导航、焦点和空值说明。禁止在页面中插入未受信的 HTML。
4. 改数据、脚本、样式或图标后，在仓库根目录执行以下命令。生成器重建浏览器样本、首页图和静态资源指纹。把源文件和对应生成物一并提交。

```sh
python3 -B scripts/build_showcase.py
python3 -B scripts/check.py
git diff --check
```

完整检查需要 Python 3.9 或更新版本及带内置测试框架的 Node.js，建议使用 Node.js 22。无需安装第三方包。只做静态检查时可以单独执行 `python3 -B scripts/verify_public_release.py`。发布前可用 `--extra-rules` 指定仓库外的本地正则规则文件，每行一条，空白行与井号开头的行跳过。不要提交规则文件。

## 提交前

- 用浏览器复核 [验收清单](docs/acceptance.md)，覆盖桌面和窄屏。记录实测、模拟与未测项。可用文字说明交互结果。
- 核对 `git status --short`、`git diff --cached --check` 与 `git diff --cached`。只提交本次公开改动，确认没有本地配置、授权数据、账户标识和生成的临时文件。
- 公开问题可从 [Issues](https://github.com/dinggegu-dot/chainpulse/issues) 提交。PR 写明解决的问题、复现步骤、检查结果和局限。影响协议的变更需要迁移说明。敏感内容按[公开范围](docs/security-and-boundary.md)处理。
- 如需回退共享分支上的改动，按依赖倒序使用 `git revert`，重新检查生成物和文档链接。
