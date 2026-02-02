module.exports = [
    {
        method: "GET",
        path: "/",
        handler: "docs.index",
        config: {
            auth: false,
        },
    },
    {
        method: "GET",
        path: "/styles.css",
        handler: "docs.styles",
        config: {
            auth: false,
        },
    },
];
