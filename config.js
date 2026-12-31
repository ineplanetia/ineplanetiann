// НАСТРОЙКИ ДОСТАВКИ. Меняйте только цифры.
// base: тенге за посылку, perKg: тенге за кг, days: [от, до] дней из Казахстана (kz) и Китая (cn)
// known: false — тариф не подтверждён, на сайте пишется «примерно». Поставьте true после договора.
const DELIVERY={
 post:{name:'Казпочта|Қазпошта|Kazpost|哈萨克邮政',base:1200,perKg:500,days:{kz:[3,7],cn:[15,30]},known:false},
 jana:{name:'Jana Post',base:1500,perKg:700,days:{kz:[2,5],cn:[12,22]},known:false},
 cargo:{name:'Карго|Карго|Cargo|货运',base:0,perKg:2000,days:{kz:[3,6],cn:[10,18]},known:false}
};
