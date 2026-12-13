# 知芽 · 部署、备份与恢复

正式使用时只运行一个写入实例。SQLite 保存账号、课程、学习数据和已上传的媒体。使用 Node 24。正式环境不要设置 `VERCEL` 变量，Vercel 只适合预览，使用临时数据，重启或切换实例后数据可能消失。预览里请只用模拟资料。

## 本地试用

在项目根目录中执行。首次启动会创建 `data/initial.json`，其中是管理员 admin 和学生 student 两个账号各自的随机密码。仅在自己的设备上查看并妥善保管。内含密码的文件、整份数据库和备份均应留在仓库外。

```sh
npm ci
node scripts/init.mjs
npm test
node scripts/backup.mjs drill
npm run build
npm start -- --hostname 127.0.0.1
```

在本机打开 [学习首页](http://127.0.0.1:3000/)。若只在可信家庭局域网测试，可将 hostname 改为本机局域网地址，让平板访问同一地址的 3000 端口。远程设备通过普通 HTTP 访问时，浏览器可能限制录音和应用安装。需要完整体验时请使用设备信任的 HTTPS 地址。

## 腾讯云 Ubuntu 私有部署

先核实 Ubuntu 使用 x86_64 架构、已安装 Docker 和 Compose v2、资源够用、3080 端口无冲突。已有服务不必停机。若端口占用，修改下文 `.env` 中的 `ZHIYA_PORT`。未完成域名和备案准备时，保持仅本机可达，部署过程无需增加公网入站端口。

建议由 GitHub Actions 完成构建。每次推送或拉取请求会触发测试、构建和容器启动检查。需要发布时，在私有仓库的 Actions 中选择 **Build and test Zhiya → Run workflow**，指定确认过的版本。手动运行成功后下载该次生成的制品，三天内有效。将制品解压到服务器独立目录，保留原版本制品方便回滚。

```sh
sha256sum -c SHA256SUMS
docker load -i zhiya.tar.gz
```

将以下设置放到与 `compose.yaml` 同目录的 `.env`，镜像名使用加载命令显示的实际标签。每次上线前检查数据卷名，部署更新应沿用同一个数据卷。

```dotenv
ZHIYA_IMAGE=zhiya:替换为完整提交哈希
ZHIYA_VOLUME=zhiya_family
ZHIYA_PORT=3080
```

```sh
docker compose config --quiet
docker compose up -d --no-build --wait --wait-timeout 120
docker compose ps
docker compose logs --tail 20 snapshots
curl -fsS http://127.0.0.1:3080/ >/dev/null
```

若在内存充足的开发机上从源码验证 Compose，保留默认镜像名 `zhiya:local` 并先运行 `docker compose build app`。不建议在 2 GB 的共享服务器上直接构建。

首次创建的账号文件位于 app 容器的 `/data/initial.json`。管理员可在受信任的私人终端中查看。不要将此文件放进网站静态目录、聊天或工单。通过已有的 SSH 本地转发连接后，浏览器打开本机映射地址完成验收。未来使用域名时，由 HTTPS 反向代理转发到回环端口，保留 Host 和 X-Forwarded-Proto，确保上传限制足够容纳 8 MB 附件。

## 自动备份

Compose 中的 snapshots 服务在网站健康后启动。首次立即备份，每十分钟检查一次，距离上份快照满 24 小时后再次运行。脚本使用 SQLite 在线备份，校验完整性、账号和题库，清除快照内的登录会话。快照完成后才以 `.db` 为扩展名发布。中断产生的 `.part` 文件不能作为正式备份。

备份保存在独立数据卷 `zhiya_snapshots` 的 `/backups` 中。独立卷仍与数据库共享同一台服务器，需定期将验证后的快照加密复制到第二台设备。脚本不会自动删除历史快照。每周检查空间和日志，至少保留最近 7 天及过去 4 周的周备份。若连续一天以上没有新快照，请检查备份服务、空间与数据卷权限。

```sh
docker compose exec -T snapshots node scripts/backup.mjs create
docker compose exec -T snapshots node scripts/backup.mjs verify /backups/替换为快照文件名.db
docker compose cp snapshots:/backups/替换为快照文件名.db ./外部备份.db
```

未使用 Compose 时，运行 `npm run backup` 一次性生成快照。默认数据目录是 `data`，备份目录是 `backups`，可通过 `ZHIYA_DIR` 和 `ZHIYA_BACKUP_DIR` 指定独立路径。可由宿主机任务计划每日执行一次，也可以将 `node scripts/backup.mjs daily` 设为常驻进程。

## 恢复演练与版本回滚

`node scripts/backup.mjs drill` 在临时目录创建测试实例，写入示例附件，保持 WAL 打开时备份，恢复到新目录，核对附件字节、课程和题库数量，并验证旧会话已失效和重复恢复被阻止。结束后只清理本次演练产生的临时目录。

恢复实际快照前先停止网站写入，保留旧卷。目标必须是全新的空卷。示例中的卷名和快照文件名请按实际情况替换。

```sh
docker compose stop snapshots app
ZHIYA_VOLUME=zhiya_recovered_01 docker compose run --rm --no-deps snapshots node scripts/backup.mjs restore /backups/替换为快照文件名.db /data
```

验证成功后，把 `.env` 的 `ZHIYA_VOLUME` 指向新卷，再执行上面的启动检查。重新登录后核对最近的学习记录、积分余额、兑换记录与媒体附件。需要撤回时先停止这两个服务，再将卷名和镜像标签恢复到上一个匹配的组合。升级镜像前先手动备份。单独撤销代码版本不会自动撤销数据库写入。

本机恢复可用 `node scripts/backup.mjs restore backups/快照文件名.db 恢复目录`。确认数据无误后在启动应用时设置 `ZHIYA_DIR` 为恢复目录。请使用备份当时的账号密码。恢复过程不会生成新的初始密码文件。
