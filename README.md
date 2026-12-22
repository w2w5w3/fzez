# 大二中·校园同人游戏

《大二中·校园同人游戏》Godot 4.7.2 校园同人卡牌对战游戏，包含鸿门宴羁绊与角色专属演出、AI v3、调试模式与粒子发射器。

## 下载（最新 v0.20.1）

- 下载页：https://w2w5w3.github.io/fzez/
- GitHub Release：https://github.com/w2w5w3/fzez/releases/tag/v0.20.1
- Windows：`daezhong-win64.exe`（单文件，约 173 MB）
- Android：`daezhong-android.apk`（arm64 debug，约 101 MB）

## 工程

- Godot 工程目录：`EZ_godot/`（主场景 `main.tscn`，脚本 `scripts/`，数据 `data/`，pixelfx 素材 `assets/vfx/pixelfx/`）
- 导出产物：`EZ_godot/build/daezhong-win64.exe`、`EZ_godot/build/daezhong-android.apk`
- 粒子发射器：游戏内任意界面连续按 A×5 或 `--fxlab` 打开（列出所有 pixelfx / HMY 特效预览）
- 调试模式：主菜单或普通选人界面连续按 Q×5 → 自由选人（出战 ≤5 / 后台 ≤11 / 羁绊多选 OR + 名字搜索）→ 可勾选木桩模式（敌方 5 个稻草人 300 血、每次攻击 1 点伤害）→ 开始游戏。调试局胜利不写入正式胜场/AI 池。

## 说明

详细修改与验证记录在 `log/` 目录；美术特效使用 `EZ_godot/tools/pixelfx`（pixelfx skill）制作并烘焙为精灵表。

## Windows 网盘备用下载
- 蓝奏云：https://wwbga.lanzoum.com/iRRdm4kirx4h （密码：fzez；仅 Windows 备用包）
