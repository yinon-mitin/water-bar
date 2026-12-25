<p align="center"><a href="https://yinon-mitin.github.io/water-bar/demo/"><img src="media/banner.ru.png" alt="WaterBar: прогресс-бар, в котором живёт вода"></a></p>

<p align="center"><a href="https://yinon-mitin.github.io/water-bar/demo/"><b>Живое демо</b></a> · <a href="README.md">English</a> · <a href="docs/development.md">Для разработчиков (на английском)</a></p>

<p align="center"><img src="media/demo.ru.webp" width="840" alt="прогресс-бар, в котором живёт вода"></p>

WaterBar превращает скучную полоску загрузки в маленький кусочек воды. Он сделан для плагинов Quickshell
и Omarchy, но работает и в любом приложении на Qt Quick, и на веб-странице.

## Что умеет вода

- **Катится.** Чем быстрее загрузка, тем сильнее валы. От края полоски они отражаются.
- **Растекается.** Край похож на низкую круглую каплю, и каждый вал толкает его дальше.
- **Превращается в пар.** Пока размер неизвестен, вода занимает всю полоску. Когда он известен, лишняя вода испаряется.
- **Запоминает.** Поверхность хранит форму скорости, как маленький график.
- **Успокаивается.** На паузе последняя волна ходит от края к краю, а потом вода только дышит.
- **Наполняется.** В конце вода поднимается доверху, и по ней пробегает блик.

Движение остаётся плавным и для файла, который скачался мгновенно, и для загрузки на несколько часов, и при плохой сети.

## Как поставить в свой плагин

```bash
git clone https://github.com/yinon-mitin/water-bar
water-bar/bin/water-bar add путь/к/плагину
```

```qml
WaterBar {
  width: parent.width
  stage: "loading"     // searching, unknown, loading, paused, done
  progress: 0.42
  speed: 1250000
  color: "#205ea6"
}
```

Это всё: вода сама сглаживает твои числа. Остальное описано в [руководстве для разработчиков](docs/development.md) (на английском).

**С Claude Code:** один раз подключи готовый скилл, а потом просто проси поставить WaterBar в нужный плагин.

```bash
ln -s "$PWD/water-bar/skills/water-bar" ~/.claude/skills/water-bar
```

## Где используется

- [Catch](https://github.com/yinon-mitin/catch), менеджер загрузок для Omarchy

## Лицензия

[MIT](LICENSE)
