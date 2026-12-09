// ===== 星間航路図データ =====
// 管理画面 (admin.html) で編集して出力できます。手で書き換えてもOKです。
// 座標 x,y は「万km」単位 (1億5千万km = 15000)。距離は座標から自動計算されます。
// links は片側に書けば双方向になります。各星は接続が 1〜4 本必要です。
// url は星の設定資料などのリンク (http:// か https:// で始まるもの。空でもOK)。
// population=人口(万人)。空は null。spare=予備の数値(今は使いません)。
// specialties / sizeClass / nodes は将来用の空欄です (今は表示しません)。
const DATA = {
  "version": 1,
  "unit": "万km",
  "applyUrl": "",
  "history": [
    "v1: 試験用ダミー10星",
    "v2: 陣営(factions)を追加",
    "v3: 星にurl欄を追加",
    "v4: 申請フォーム用に applyUrl と neutral を追加",
    "v5: 本番用の初期配置(50星・5国)",
    "v6: 星に人口(population)と予備の数値(spare)の欄を追加"
  ],
  "factions": [
    {"id":"F01","name":"中立"}
  ],
  "countries": [
    {"id":"C00","name":"無所属","color":"#9aa5c0","faction":null,"neutral":true},
    {"id":"C01","name":"中立都市オネイロス","color":"#c212f3","faction":null,"user":"miukone"},
    {"id":"C02","name":"仮国2","color":"#5fd38d","faction":null},
    {"id":"C03","name":"仮国3","color":"#ff7a6b","faction":null},
    {"id":"C04","name":"仮国4","color":"#ffc857","faction":null},
    {"id":"C06","name":"新しい国","color":"#4aa3ff","faction":null}
  ],
  "planets": [
    {"id":"P01","name":"","x":2200,"y":-55300,"owner":"C00","links":["P02","P03","P04","P07"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P02","name":"","x":-1700,"y":-67400,"owner":"C00","links":["P03","P04","P05"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P03","name":"","x":-13200,"y":-55000,"owner":"C00","links":["P05","P06"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P04","name":"","x":12300,"y":-66000,"owner":"C00","links":["P07"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P05","name":"","x":-14800,"y":-65400,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P06","name":"","x":-12700,"y":-39800,"owner":"C00","links":["P08","P50"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P07","name":"","x":19400,"y":-60000,"owner":"C00","links":["P09"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P08","name":"","x":-1600,"y":-33900,"owner":"C00","links":["P09"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P09","name":"","x":16300,"y":-40700,"owner":"C00","links":["P10"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P10","name":"","x":25000,"y":-35000,"owner":"C00","links":["P16","P19"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P11","name":"","x":57100,"y":-21700,"owner":"C00","links":["P12","P14","P16","P17"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P12","name":"","x":57300,"y":-5000,"owner":"C00","links":["P13","P14","P15"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P13","name":"","x":40200,"y":-12200,"owner":"C00","links":["P16","P18","P19"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P14","name":"","x":68400,"y":-15600,"owner":"C00","links":["P15","P17"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P15","name":"","x":67600,"y":-5200,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P16","name":"","x":38800,"y":-31400,"owner":"C00","links":["P19"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P17","name":"","x":68200,"y":-30700,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P18","name":"","x":37200,"y":-2300,"owner":"C00","links":["P19","P20"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P19","name":"","x":31100,"y":-20600,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P20","name":"","x":43100,"y":14000,"owner":"C00","links":["P27","P28"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P21","name":"","x":31200,"y":39500,"owner":"C00","links":["P22","P23","P25","P27"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P22","name":"","x":33800,"y":50400,"owner":"C00","links":["P23","P24","P26"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P23","name":"","x":23100,"y":49800,"owner":"C00","links":["P26","P29"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P24","name":"","x":47000,"y":39800,"owner":"C00","links":["P27"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P25","name":"","x":20300,"y":32500,"owner":"C00","links":["P28","P29"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P26","name":"","x":22700,"y":59700,"owner":"C00","links":["P29"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P27","name":"","x":42000,"y":28600,"owner":"C00","links":["P28"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P28","name":"","x":26700,"y":24400,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P29","name":"","x":11100,"y":42200,"owner":"C00","links":["P30"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P30","name":"","x":-700,"y":45700,"owner":"C00","links":["P34","P36"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P31","name":"","x":-30300,"y":41000,"owner":"C00","links":["P32","P34","P35","P36"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P32","name":"","x":-39000,"y":47700,"owner":"C00","links":["P33","P37","P38"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P33","name":"","x":-35000,"y":55800,"owner":"C00","links":["P37","P39"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P34","name":"","x":-17000,"y":46600,"owner":"C00","links":["P36","P39"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P35","name":"","x":-31300,"y":28600,"owner":"C00","links":["P36","P38","P40"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P36","name":"","x":-18200,"y":34300,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P37","name":"","x":-49500,"y":48900,"owner":"C00","links":["P38"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P38","name":"","x":-43200,"y":29700,"owner":"C00","links":["P40"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P39","name":"","x":-23200,"y":60500,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P40","name":"","x":-43000,"y":14100,"owner":"C00","links":["P44"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P41","name":"","x":-57300,"y":-13500,"owner":"C00","links":["P42","P43","P44","P49"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P42","name":"","x":-44400,"y":-16800,"owner":"C00","links":["P43","P47","P48"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P43","name":"","x":-56300,"y":-23900,"owner":"C00","links":["P45","P46"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P44","name":"","x":-53800,"y":-4100,"owner":"C00","links":["P49"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P45","name":"","x":-65900,"y":-24400,"owner":"C00","links":["P46","P49"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P46","name":"","x":-51300,"y":-32600,"owner":"C00","links":["P48"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P47","name":"","x":-34500,"y":-19600,"owner":"C00","links":["P48","P50"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P48","name":"","x":-40500,"y":-30600,"owner":"C00","links":["P50"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P49","name":"","x":-70600,"y":-11800,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P50","name":"","x":-25900,"y":-34700,"owner":"C00","links":[],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P51","name":"ニュクス","x":0,"y":0,"owner":"C01","links":["P08","P18","P47"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]},
    {"id":"P52","name":"","x":-18548,"y":6626,"owner":"C00","links":["P30","P40","P51"],"url":"","population":null,"spare":null,"sizeClass":null,"specialties":[]}
  ],
  "nodes": []
};
