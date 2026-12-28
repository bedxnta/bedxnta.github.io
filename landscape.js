// Paint each pixel layer once. CSS handles the sky, movement and day/night fade.
(() => {
    const scene = document.querySelector(".scene");
    const landscape = scene.querySelector(".landscape");
    const W = 192, H = 152;
    function layer(name) {
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        canvas.className = name;
        canvas.setAttribute("aria-hidden", "true");
        landscape.append(canvas);
        return canvas.getContext("2d");
    }

    function paint(night) {
        let seed = 1248;
        const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
        const int = n => Math.floor(random() * n);
        const mode = night ? "night" : "day";
        const colors = (a, b) => (night ? b : a).split(" ").map(c => "#" + c);
        let ctx = layer(mode + " clouds");
        function block(x, y, w, h, color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
        }

        const [white, shade, mist] = colors("fffef3 dcf4ff a9d7ff","6468ae 504e95 343777");
        function cloud(x,y,size) {
            for (let i=0; i<size; i++) {
                const t = i/size;
                const h = Math.round(Math.sin(t*Math.PI) * (4+Math.sin(t*12)*1.7) + random());
                block(x+i*3,y-2*h,3,h*2+2,white);
                block(x+i*3,y-int(2),3,2+int(2),shade);
            }
            block(x-4,y+2,size*3+10,1,shade);
            block(x-8,y+5,13,1,mist);
            block(x+size*3-6,y+4,14,1,white);
        }
        cloud(-13,46,16);
        cloud(150,29,22);
        cloud(105,18,8);
        cloud(61,39,10);
        cloud(119,51,12);
        cloud(24,54,14);

        ctx = layer(mode + " peaks");
        function ridge(points, palette, snow) {
            let k=1, noise=0;
            for (let x=0;x<W;x++) {
                if (x>points[k][0]) k++;
                const [x0,y0]=points[k-1], [x1,y1]=points[k];
                const h=y0+(y1-y0)*(x-x0)/(x1-x0);
                noise=noise*.8+random()*2-1;
                const y=Math.round(h+noise);
                const sunny=y1<y0;
                block(x,y,1,96-y,palette[0]);
                const edge=Math.floor(5+6*Math.cos(x*.22)+12*random());
                block(x,y,1,Math.max(1,edge),palette[sunny?1:2]);
                if (snow) {
                    const cap=58-y+Math.sin(x*.5)*3+int(4);
                    if (cap>0) block(x,y,1,cap*(sunny?1:.48),sunny?white:shade);
                }
            }
        }
        ridge([[0,58],[17,65],[51,42],[63,54],[69,51],[93,69],[121,57],[137,63],[160,44],[192,62]],
            colors("8db9e9 aed8fa 7fa8de","51488b 8964b0 624891"),true);
        ridge([[0,59],[13,54],[44,75],[60,65],[77,71],[100,61],[126,74],[151,68],[165,62],[192,67]],
            colors("659cd4 77b4e6 6698d3","363f7d 5c5295 484280"));

        ctx = layer(mode + " valley");
        const [far, middle, bank, water, ripple, light, glint] = colors(
            "4989b2 277498 225e7c 55bedf 76deed a0e5fc f8ffd8",
            "29376a 242651 211e41 354889 445795 6a73b9 d6ecff"
        );
        for (let x=0;x<W;x++) {
            const y=74+Math.floor(Math.sin((x-20)*.05)*4 + Math.cos(x*.089)*2)-int(4);
            block(x,y,1,92-y,far);
            const y2=82+Math.sin((x-9)*.064)*3-int(4);
            block(x,y2,1,92-y2,middle);
            block(x,88+int(3),1,3,bank);
        }
        block(0,91,W,45,water);
        block(0,91,W,1,light);
        for (let i=0;i<125;i++) {
            block(int(W),92+int(25),2+int(11),1,i%2?ripple:light);
        }
        for(let i=0;i<26;i++) block(26+int(23),92+int(19),int(10)+1,1,glint);

        const trees = colors("194e57 277366 409570 6bbc71 92d06c","161c3d 202952 293764 394e76 576595");
        function pine(x,y,height,depth) {
            block(x-1,y-height,2,height,trees[depth]);
            for(let j=1; j<height-4; j++) {
                const w=Math.floor(j*.19+ (j%7)*.42 + random());
                block(x-w,y-height+j,2*w+1,1,trees[depth]);
                block(x-w,y-height+j,w+int(3),1,trees[depth+1]);
                if (j%7<4) block(x-w,y-height+j,int(w+1)+1,1,trees[depth+2]);
            }
        }
        for (let i=0;i<18;i++) {
            const x=int(48);
            pine(x,111,44-x*.65+int(7),2);
            pine(W-x,110,50-x*.68+int(9),2);
        }
        for(const [x,y,h] of [[17,119,37],[4,121,59],[155,114,39],[176,110,54],[190,116,78]]) pine(x,y,h,1);
        pine(181,118,65,0);
        pine(1,120,50,0);

        ctx = layer(mode + " meadow");
        const grass = colors("256451 468b43 6fac40 92c94a badd56 d5eb75","151938 22345a 275047 327063 44947b 74ba94");
        const soil = colors("482f37 674039 86513b 98623e b17b4e","0c1029 1a1730 261f39 352641 43304c");
        for(let x=0;x<W;x++){
            const y=106+Math.floor(1.5*Math.sin(x*.057)+int(2));
            const edge=129+Math.floor(Math.sin(x*.16)*2)+int(3);
            block(x,y,1,edge-y,grass[3]);
            block(x,y,1,int(3)+1,grass[5]);
            block(x,edge,1,H-edge,soil[1]);
            block(x,edge-3,1,6+int(4),grass[1]);
        }
        for(let i=0;i<340;i++) {
            const x=int(W), y=136+int(16);
            block(x,y,2+int(4),1+int(4),soil[int(5)]);
        }
        for(let i=0;i<540;i++) {
            const x=int(W),y=109+int(23);
            block(x,y,1+int(6),int(2)+1,grass[y<117?int(3)+3:int(4)+1]);
        }
        function sprig(x,y) {
            block(x,y-4,1,5,grass[1]);
            block(x-1,y-2,1,3,grass[1]);
            block(x-2,y-3,1,2,grass[2]);
            block(x+1,y-3,1,3,grass[4]);
            block(x+2,y-4,1,2,grass[5]);
        }
        for(let i=0;i<100;i++) {
            const x=int(W),y=106+int(25);
            if(x<69 || x>123 || y>118) sprig(x,y);
        }
        const petals = colors("fff6cf f85a49 ffb52a 588cff ff96af","d1ccff f26689 fbc664 8189ef d998f3");
        function flower(x,y,i,h) {
            block(x-2,y,5,1,grass[1]);
            block(x,y-h,1,h,grass[0]);
            block(x+1,y-3,2,2,grass[2]);
            block(x-2,y-4,2,1,grass[1]);
            block(x-2,y-h-1,5,2,petals[i]);
            block(x-1,y-h-2,2,4,petals[i]);
            block(x,y-h-1,1,2,"#ffe768");
        }
        for(const [x,y,c,h] of [[6,114,2,6],[15,111,0,8],[22,118,1,9],[28,120,1,6],[44,112,0,5],[51,110,2,7],[57,117,0,5],[12,127,3,6],[37,128,2,4],[68,124,0,7],[77,127,2,4],[103,126,0,4],[128,115,1,7],[137,111,1,9],[146,117,2,4],[151,112,0,7],[162,122,0,8],[169,120,4,6],[180,115,0,6],[187,127,1,9],[121,128,3,6]]) flower(x,y,c,h);
    }
    paint(false);
    paint(true);

    for (let i=0;i<24;i++) {
        const particle = document.createElement("i");
        particle.style.left = (4 + (i * 37 % 92)) + "%";
        particle.style.top = (4 + (i * 11 % 36)) + "%";
        particle.style.animationDelay = (-i*.37) + "s";
        scene.append(particle);
    }
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entry]) => {
            scene.classList.toggle("offscreen", !entry.isIntersecting);
        }).observe(scene);
    }
    scene.addEventListener("pointermove", e => {
        if(e.pointerType !== "mouse") return;
        const b=scene.getBoundingClientRect();
        scene.style.setProperty("--drift", ((e.clientX-b.left)/b.width-.5)*16+"px");
    });
    scene.addEventListener("pointerleave", () => scene.style.removeProperty("--drift"));
    const avatar = scene.querySelector(".avatar");
    scene.addEventListener("click", () => {
        if (scene.classList.contains("jump")) return;
        scene.classList.add("jump");
        avatar.addEventListener("animationend", e => {
            if (e.animationName === "hop") scene.classList.remove("jump");
        }, { once: true });
    });
})();
