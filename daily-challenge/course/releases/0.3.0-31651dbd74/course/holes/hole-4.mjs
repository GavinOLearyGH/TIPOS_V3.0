// Registered to the supplied aerial and Hole 4 yardage book. Engine coordinates are metres.
import {geometryPath,sampleGeometryPath} from '../../core/geometry.mjs';
import {ease} from '../../core/physics.mjs';

const greenCenter=[1870,257];
const k=420*.9144/Math.hypot(greenCenter[0]-190,greenCenter[1]-237);
const point=(x,z)=>({x:x*k,z:z*k});
const tee=(id,name,yards,z)=>({id,name,yards,...point(
    greenCenter[0]-Math.sqrt((yards*.9144/k)**2-(greenCenter[1]-z)**2),z)});
// Register the aerial at the rear tee and green center in the existing course frame.
const aerial=(x,y)=>[190+(x-175)*1680/1520,237+(y-533)*1680/1520];
const trace=path=>path.replace(/(\d+) (\d+)/g,(_,x,y)=>aerial(+x,+y).map(v=>v.toFixed(2)).join(' '));
const outOfBounds=trace('M106 705 Q361 725 630 731 Q1000 788 1340 749 Q1620 711 1756 629 Q1807 587 1841 564');
// The letters mark specific points at bunker edges, not the bunker centers.
const carryMarkers=[
    ['A',934,437],['B',962,568],['C',1133,542],['D',1140,429],['E',1229,427]
].map(([id,x,y])=>({id,...point(...aerial(x,y))}));

export const hole4={
    id:'springhaven-4',number:4,name:'The Springhaven Club - Hole 4',
    title:'The downhill dogleg',par:4,
    description:'Carry the left-side bunkers for an open approach or play right and face a blind downhill shot. Out of bounds runs along the right.',
    about:'The tees, dogleg and hazards follow the yardage book and aerial. The putting contours and bunker depths use the existing playtested terrain model.',
    plan:{width:2034,height:550,metresPerUnit:k},
    bounds:{minX:100*k,maxX:2034*k,minZ:-25*k,maxZ:550*k},
    airClearance:20,renderStep:.75,pathWidth:1.8,
    tees:[tee('1896','1896 (Black)',420,237),tee('rawlins','Rawlins (Blue)',400,235),
        tee('butler','Butler (Silver)',380,228),tee('dixon','Dixon (White)',324,267)],
    pins:[{id:'center',name:'Center',...point(...greenCenter)}],
    aimPoints:[point(...aerial(1060,445))],
    flyoverPoints:[[790,526],[1050,427],[1300,507],[1535,548]].map(([x,y])=>point(...aerial(x,y))),
    carryMarkers,
    shapes:{
        tee:trace('M164 512 L334 501 L339 549 L167 557 Z M513 542 L569 531 L578 576 L523 589 Z'),
        fairway:trace('M683 543 Q684 509 729 469 Q783 414 826 426 Q845 443 873 453 Q912 478 939 450 Q955 431 950 392 Q944 349 978 337 Q1031 326 1079 353 Q1115 370 1127 414 Q1141 441 1172 431 Q1204 426 1235 446 Q1269 468 1308 458 Q1374 444 1425 480 Q1476 508 1523 516 Q1574 519 1617 502 Q1644 495 1678 517 L1685 567 Q1659 594 1619 593 Q1586 586 1563 582 Q1537 572 1507 589 Q1460 611 1393 598 Q1280 584 1202 550 Q1158 532 1139 516 Q1115 496 1079 512 Q1040 523 1014 550 Q972 592 921 597 Q828 606 759 595 Q698 586 683 543 Z'),
        surround:trace('M1624 527 Q1645 510 1689 504 Q1735 496 1750 521 Q1765 548 1745 577 Q1725 605 1689 602 Q1653 596 1633 574 Q1621 552 1624 527 Z'),
        green:trace('M1647 536 Q1664 522 1699 517 Q1730 512 1740 530 Q1749 553 1731 574 Q1716 591 1694 591 Q1676 587 1660 576 Q1646 563 1647 536 Z'),
        sand:[
            'M856 447 Q852 434 868 430 Q880 426 891 418 Q905 407 915 418 Q920 427 924 437 Q938 447 924 457 Q907 464 885 466 Q860 464 856 447 Z',
            'M989 568 Q999 553 1023 543 Q1039 535 1046 526 Q1060 511 1064 530 Q1064 543 1056 561 Q1044 583 1018 592 Q994 600 986 585 Q982 576 989 568 Z',
            'M1079 549 Q1081 530 1097 519 Q1111 512 1126 522 Q1140 529 1144 546 Q1145 557 1128 558 Q1115 556 1104 552 Q1093 553 1086 559 Q1077 559 1079 549 Z',
            'M1163 420 Q1158 409 1170 401 Q1180 394 1190 402 Q1202 411 1210 405 Q1221 398 1231 411 Q1247 426 1247 443 Q1247 453 1235 456 Q1227 459 1221 467 Q1206 474 1198 453 Q1193 436 1180 433 Q1168 430 1163 420 Z',
            'M1516 606 Q1512 596 1524 590 Q1531 575 1541 575 Q1556 574 1565 588 Q1572 598 1559 605 Q1552 608 1549 618 Q1537 628 1525 623 Q1517 619 1516 606 Z',
            'M1610 613 Q1609 600 1625 596 Q1647 589 1663 597 Q1681 599 1685 609 Q1686 621 1670 623 Q1657 618 1644 624 Q1624 635 1614 626 Q1609 621 1610 613 Z',
            'M1648 497 Q1647 484 1659 483 Q1670 482 1677 489 Q1686 491 1692 486 Q1704 485 1703 501 Q1705 515 1691 519 Q1671 522 1659 515 Q1649 510 1648 497 Z',
            'M1745 510 Q1740 500 1750 497 Q1761 496 1765 506 Q1767 512 1763 519 Q1776 524 1773 534 Q1771 544 1760 548 Q1751 551 1751 538 Q1748 531 1745 526 Q1743 517 1745 510 Z'
        ].map(trace).join(' ')
    },
    paths:[
        'M146 0Q145 88 143 185Q137 255 124 322L112 414',
        'M350 0Q331 56 281 97Q252 129 199 151Q156 177 159 226Q151 267 172 287Q288 276 369 282Q540 302 701 310Q782 318 849 338Q1035 377 1246 370Q1420 355 1600 362Q1750 359 1830 342Q1941 306 2034 283',
        'M306 65Q339 103 386 111Q417 125 448 168Q497 197 500 243L501 289Q488 314 440 325Q409 331 387 348'
    ],
    outOfBounds,outOfBoundsSide:'right',
    boundaryStakes:sampleGeometryPath(geometryPath(outOfBounds)[0],32).map(({x,z})=>point(x,z)),
    scenery:{
        trees:[
            [413,456,8],[292,317,9],[533,205,10],[785,333,9],[1049,273,10],
            [1233,248,11],[1385,267,10],[1448,352,12],[1572,402,10],
            [882,648,10],[936,668,11],[1128,604,10],[1177,688,11],
            [1389,688,10],[1492,693,11],[1578,679,10],[1697,626,10],[1792,584,10]
        ].map(([x,y,height])=>({...point(...aerial(x,y)),height}))
    },
    terrain:{
        baseRipple:.06,rippleLength:65,bunkerDepth:.78,bunkerBlend:1.6,
        elevation(x,z){
            // The right side holds its height longer before the fairway falls toward the green.
            const shoulder=1190+175*ease((z-178)/95);
            const descent=-15*.3048*ease((x-shoulder)/(1820-shoulder));
            const mound=.50*Math.exp(-(((x-1345)/100)**2+((z-285)/55)**2));
            const grade=descent+mound;
            // Front-left runoff feathers into a level floor outside the run-up.
            const collection=ease((x-1650)/85)*(1-ease((x-1780)/55))*
                (1-ease((z-198)/53));
            const collectionFloor=-15*.3048-.60;
            // Keep the deeper bank tight to the left greenside bunker.
            const bunkerBank=12*.3048*ease((x-1795)/40)*(1-ease((x-1900)/115))*
                (1-ease((z-192)/34));
            // Lift the left bunker floor and back-left surround into the bank.
            const backLeftLift=.82*ease((x-1800)/42)*(1-ease((x-1915)/95))*
                ease((z-172)/24)*(1-ease((z-203)/22));
            return grade+(collectionFloor-grade)*collection-bunkerBank+backLeftLift;
        }
    },
    green:{
        front:1806,depth:117,center:greenCenter,blend:[95,71],backToFrontRise:0,
        contour(x,z){
            const rise=.34*ease((x-1806)/57);
            const back=ease((x-1863)/60);
            return rise-back*(.16+(257-z)*.003);
        }
    },
    provisional:['Exact stake line beside Chester Road','Elevation datum for printed offsets','Green slope survey and bunker-floor depths'],
    sources:['Supplied Springhaven Hole 4 yardage-book pages','Supplied Hole 4 aerial','Prior playtest terrain adjustments']
};
