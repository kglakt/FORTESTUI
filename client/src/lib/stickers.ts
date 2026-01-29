export const STICKER_PACKS = [
    {
        id: "pack_kido_mascot",
        name: "KIDO Mascot",
        type: "mixed", // static + dynamic
        stickers: [
            // Static set (simulated with emojis or paths)
            { id: "kido_heart", type: "static", url: "/stickers/kido_heart.svg" },
            { id: "kido_hug", type: "static", url: "/stickers/kido_hug.svg" },
            { id: "kido_star", type: "static", url: "/stickers/kido_star.svg" },
            { id: "kido_party", type: "static", url: "/stickers/kido_party.svg" },
            // Animated set (simulated)
            { id: "kido_dance", type: "animated", url: "/stickers/kido_dance.svg" },
            { id: "kido_cheer", type: "animated", url: "/stickers/kido_cheer.svg" }
        ]
    },
    {
        id: "pack_cat_memes",
        name: "Meow Memes",
        type: "static",
        stickers: [
            { id: "cat_ok", type: "static", url: "/stickers/cat_ok.svg" },
            { id: "cat_cry", type: "static", url: "/stickers/cat_cry.svg" },
            { id: "cat_sus", type: "static", url: "/stickers/cat_sus.svg" },
            { id: "cat_love", type: "static", url: "/stickers/cat_love.svg" }
        ]
    },
    {
        id: "pack_text_bubbles",
        name: "Shoutouts",
        type: "static",
        stickers: [
            { id: "text_bingo", type: "static", url: "/stickers/text_bingo.svg" },
            { id: "text_kinh", type: "static", url: "/stickers/text_kinh.svg" },
            { id: "text_haha", type: "static", url: "/stickers/text_haha.svg" },
            { id: "text_sad", type: "static", url: "/stickers/text_sad.svg" }
        ]
    }
];
