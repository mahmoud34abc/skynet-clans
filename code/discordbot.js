/* eslint-disable no-redeclare */
//new discord bot stuff handler
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const path = require('path');
const { Client, GatewayIntentBits, EmbedBuilder, MessageEmbed, AttachmentBuilder, Intents, Options } = require('discord.js');

const { promiseAccess, removeFile } = require('./Modules/fileHelper.cjs');

const isUpdatedDiscord = process.env.UPDATEDDISCORD == "true";
const botPrefix = "c!"

var brokenTyping = false
var brokenTypingInterval = null
var currentMZRPGPendingOutfitsCount = 0

function getStackTrace() {
    var stack;

    try {
        throw new Error('');
    }
    catch (error) {
        stack = error.stack || '';
    }

    stack = stack.split('\n').map(function (line) { return line.trim(); });
    return stack.splice(stack[0] == 'Error' ? 2 : 1);
}

function getClient() {
    if (isUpdatedDiscord) {
        return new Client({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent,
            ],
            makeCache: Options.cacheWithLimits({
                ...Options.DefaultMakeCacheSettings,
                MessageManager: 10,
            }),
            sweepers: {
                ...Options.DefaultSweeperSettings,
                messages: { interval: 300, lifetime: 600 },
            },
        });
    } else {
        return new Client({ intents: [Intents.FLAGS.GUILDS, Intents.FLAGS.GUILD_MESSAGES, Intents.FLAGS.MESSAGE_CONTENT] });
    }
}

var MessageListeners = {}

function WaitForMessage(MessageType) {
    if (MessageListeners[MessageType] == undefined || MessageListeners[MessageType] == null) {
        MessageListeners[MessageType] = []
    }

    return new Promise((resolve) => {
        MessageListeners[MessageType].push(resolve)
    });
}

const client = getClient()
const botOnline = new Promise(resolve => {
    client.on("clientReady", () => { //set the bot status
        console.log("Skynet Clans bot is online");
        client.user.setPresence({
            status: "idle",
            activities: [{
                name: "modcalls & handling bans",
                type: 0
            }]
        });
        resolve(true);
    });
});

// Send script messages
function shareData(data) {
    //console.log("Sent from Discord")
    process.send(data);
}

function convertToString(value) {
    var valueType = typeof (value)

    switch (valueType) {
        case "string": {
            return value
        }
        case "number": {
            return value.toString()
        }
        case "boolean": {
            if (value) return "Yes"
            return "No"
        }
        case "bigint": {
            return value.toString()
        }
        case "symbol": {
            return value.toString()
        }
        case "null": {
            return "[null]"
        }
        case "undefined": {
            return "[undefined]"
        }
        default: {
            return "[A " + valueType + " was passed as a value]"
        }
    }
}

function embedMessage(details, preEmbed) {
    function performEmbedChanges(anEmbed) {
        for (var [key, value] of Object.entries(details)) {
            //console.log(key, value)
            switch (key) {
                case "title": {
                    anEmbed.setTitle(value)
                    break;
                }

                case "author": {
                    if (!value.name && !value.iconURL && !value.URL) {
                        anEmbed.setAuthor({ name: convertToString(value) })
                    }

                    if (value.name) {
                        anEmbed.setAuthor({ name: convertToString(value.name) })
                    }
                    if (value.iconURL) {
                        anEmbed.setAuthor({ iconURL: convertToString(value.iconURL) })
                    }
                    if (value.URL) {
                        anEmbed.setAuthor({ url: convertToString(value.URL) })
                    }
                    break;
                }

                case "color": {
                    anEmbed.setColor(value)
                    break;
                }

                case "description": {
                    anEmbed.setDescription(convertToString(value))
                    break;
                }

                case "footer": {
                    if (isUpdatedDiscord) {
                        if (value.iconURL) {
                            anEmbed.setFooter({ text: convertToString(value.text), iconURL: convertToString(value.iconURL) })
                        } else {
                            if (value.text) {
                                anEmbed.setFooter({ text: convertToString(value.text) })
                            } else {
                                anEmbed.setFooter({ text: convertToString(value) })
                            }
                        }
                    } else {
                        if (value.text) {
                            anEmbed.setFooter(convertToString(value.text))
                        } else {
                            anEmbed.setFooter(convertToString(value))
                        }
                    }
                    break;
                }

                case "image": {
                    if (convertToString(value) !== "") {
                        anEmbed.setImage(convertToString(value))
                    }
                    break;
                }

                case "thumbnail": {
                    if (convertToString(value) !== "") {
                        anEmbed.setThumbnail(convertToString(value))
                    }
                    break;
                }

                case "url": {
                    anEmbed.setUrl(convertToString(value))
                    break;
                }

                case "timestamp": {
                    anEmbed.setTitle(value)
                    break;
                }

                case "fields": {
                    Object.keys(value).forEach(function (key) {
                        var localValue = value[key]
                        localValue.name = convertToString(localValue.name)
                        localValue.value = convertToString(localValue.value)
                    });

                    anEmbed.addFields(value)
                    break;
                }
            }
        }
    }

    if (preEmbed !== undefined && preEmbed !== null) {
        //perform changes and return
        performEmbedChanges(preEmbed)
        return
    }

    var embed
    if (isUpdatedDiscord) {
        embed = new EmbedBuilder()
    } else {
        embed = new MessageEmbed()
    }

    performEmbedChanges(embed)

    return embed
}

async function sendMessageTyping(Channel, isTest) {
    return new Promise(async (resolve) => {
        if ((!brokenTyping) || isTest) {
            var sent = false

            setTimeout(() => {
                if (!sent) {
                    if (!brokenTyping) {
                        brokenTyping = true
                        console.warn("Discord typing indicator is not responding, opting to using messages instead..")

                        brokenTypingInterval = setInterval(async () => {
                            if (!brokenTyping) { return }

                            var worked = await sendMessageTyping(Channel, true)
                            if (worked) {
                                console.warn("Discord typing indicator is now responding, returning to message typing indicators..")
                                brokenTyping = false
                                clearInterval(brokenTypingInterval)
                                brokenTypingInterval = null
                            }
                        }, 1000 * 60 * 60);
                    }

                    if (isTest) {
                        resolve(false)
                    } else {
                        Channel.send("-# *Working on it...*")
                    }
                    resolve(false)
                }
            }, 5000);

            await Channel.sendTyping();
            sent = true
            resolve(true)
        } else {
            await Channel.send("-# *Working on it...*")
            resolve(true)
        }
    });
}

//var SlashCommands = {

//}

async function messageHandler(message) {
    var member = message.member
    var messageContent = message.content

    var args = messageContent.trim().split(/ +/g);
    var cmd = args[0].slice(botPrefix.length).toLowerCase();

    switch (cmd) {
        case "gameban": {
            var allowedRoles = ["719857755036581908", "719857778675417098", "727939786815569981", "1282069297186865152", "1291525088159727737", "720057768459108425"]
            //var allowedRoles = []
            var allowed = false

            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null | args[2] == null | args[3] == null) {
                message.channel.send("Missing arguements! `[c!gameban <userId/userName> <gameName> <banType> [banReason>]`")
                return
            }

            var raw = args[3].toLowerCase();
            var numbers = raw.match(/-?\d+(\.\d+)?/g);
            var value = numbers ? parseFloat(numbers[0]) : 0;

            if (raw.includes("perm")) {
                args[3] = "perm";
            } else if (raw.includes("d")) {
                args[3] = (value * 60 * 60 * 24).toString() + "s";
            } else if (raw.includes("h")) {
                args[3] = (value * 60 * 60).toString() + "s";
            } else if (raw.includes("m")) {
                args[3] = (value * 60).toString() + "s";
            } else if (raw.includes("s")) {
                args[3] = value.toString() + "s";
            }

            var banReason = ""
            var skip = 0
            for (var word of args) {
                if (skip > 3) {
                    //console.log(word);
                    banReason = banReason + word + " "
                }
                skip = skip + 1
            }

            if (banReason == "") {
                banReason = "No reason provided"
            }

            var issuedBy = member.displayName + " (" + member.user.id + ")"

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "OpenCloudBan",
                Payload: {
                    ServerToSendTo: "719673864111652936",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], args[2], args[3], banReason, issuedBy]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Sending to ROBLOX...")
            await sendMessageTyping(message.channel);
            break;
        }

        case "viewban": {
            var allowedRoles = ["726746155970461769", "727940388765040650", "719857755036581908", "719857778675417098", "727939786815569981", "1282069297186865152", "1291525088159727737", "720057768459108425"]
            //var allowedRoles = []
            var allowed = false
            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null) {
                message.channel.send("Missing arguements! `c!viewban <userId/userName> <gameName>`")
                return
            }

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "OpenCloudViewBan",
                Payload: {
                    ServerToSendTo: "719673864111652936",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], args[2]]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Fetching from ROBLOX...")
            sendMessageTyping(message.channel);
            break;
        }

        case "robloxcommand": {
            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "SendToRoblox",
                Payload: {
                    GameName: "phoenix",
                    Payload: {
                        MessageType: "Command",
                        Arguements: {},
                    },
                },
            }]

            shareData(dataToSend)
            message.channel.send(":clock3: Sending command to game.. This may take a while.")
            break;
        }

        case "adonis": {
            var adonisCommandToSend = messageContent.split(botPrefix + cmd + " ")[1];

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "SendToRoblox",
                Payload: {
                    GameName: "phoenix",
                    Payload: {
                        MessageType: "AdonisCommand",
                        Arguements: {
                            Command: adonisCommandToSend,
                        },
                    },
                },
            }]

            shareData(dataToSend)
            message.channel.send(":clock3: Sending global adonis command to game.. This may take a while.")
            break;
        }

        case "deleteoutfit": {
            var allowedRoles = ["1543230108125372557"]
            //var allowedRoles = []
            var allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null) {
                message.channel.send("Missing arguements! `c!deleteoutfit <outfitId>`")
                return
            }

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "MZRPGOutfitDelete",
                Payload: {
                    ServerToSendTo: "1540111553456504912",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], message.author.id]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Fetching from ROBLOX...")
            message.channel.send({ content: "Queued delete for `" + args[1] + "`, it may take up to 5 minutes to receive a response!" })
            break;
        }

        case "lookupuseroutfits": {
            var allowedRoles = ["1543230108125372557"]
            //var allowedRoles = []
            var allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null) {
                message.channel.send("Missing arguements! `c!lookupuseroutfits <userId/userName>`")
                return
            }

            var ownedOutfitsOnly = false
            var firstLetter = "f"

            if (args[2] !== null && args[2] !== undefined) {
                args[2] = args[2].toLowerCase()
                firstLetter = args[2].charAt(0)
            }

            if (firstLetter == "t" || firstLetter == "o" || (args[2] !== null && args[2] !== undefined && (args[2].toLowerCase() == "owned" || args[2].toLowerCase() == "true"))) {
                ownedOutfitsOnly = true
            }

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "MZRPGOutfitsLookup",
                Payload: {
                    ServerToSendTo: "1540111553456504912",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], message.author.id, ownedOutfitsOnly]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Fetching from ROBLOX...")
            message.channel.send({ content: "Queued outfits lookup for user `" + args[1] + "` with `ownedOutfitsOnly` set to `" + ownedOutfitsOnly + "`.\nIt may take up to 5 minutes to receive a response!" })
            break;
        }

        case "blockasset": {
            var bypass = true
            if (bypass) {
                break;
            }

            var allowedRoles = ["1543230108125372557"]
            //var allowedRoles = []
            var allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null) {
                message.channel.send("Missing arguements! `c!blockasset <assetId>`")
                return
            }

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "MZRPGAssetBlockAdd",
                Payload: {
                    ServerToSendTo: "1540111553456504912",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], message.author.id]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Fetching from ROBLOX...")
            message.channel.send({ content: "Queued asset block for `" + args[1] + "`, it may take up to 5 minutes to receive a response!" })
            break;
        }

        case "rtbf": {
            var allowedRoles = ["1543230520186642462"]
            //var allowedRoles = []
            var allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (var roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                message.channel.send("You do not have permission to use this command!")
                return
            }

            if (args[1] == null) {
                message.channel.send("Missing arguements! `c!rtbf <userId>`")
                return
            }

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "MZRPGRTBFRequest",
                Payload: {
                    ServerToSendTo: "1540111553456504912",
                    OriginalChannelId: message.channel.id,
                    Arguements: [args[1], message.author.id]
                },
            }]
            shareData(dataToSend)

            //performOpenCloudBan(args[1], "phoenix", args[3], banReason, issuedBy)
            //await message.channel.send(":clock3: Fetching from ROBLOX...")
            message.channel.send({ content: "Queued RTBF request for user `" + args[1] + "`.\nIt may take up to 5 minutes to receive a response!" })
            break;
        }

        case "ping": {
            var messageSendingTime = Date.now()
            //var orgMsg = await message.channel.send({ content: ":ping_pong: Ping.."})
            var validPing = await sendMessageTyping(message.channel);
            var messageReceivedTime = Date.now();

            var dataToSend = [{
                MessageTo: "webhook.js",
                Type: "Ping",
                Payload: {}
            }]

            var frameworkSendingTime = Date.now()
            shareData(dataToSend)
            await WaitForMessage("Pong")
            var frameworkReceivedTime = Date.now()

            dataToSend = [{
                MessageTo: "webhook.js",
                Type: "RobloxAPIPing"
            }]

            shareData(dataToSend)
            var response = await WaitForMessage("RobloxAPIPong")
            var robloxPing = response.Payload.Ping
            //console.log("got roblox api ping")

            var DiscordPingLine = ""
            var RobloxPingLine = ""
            var FrameworkPingLine = ""

            if (message.guild.id == "1540111553456504912") {
                dataToSend = [{
                    MessageTo: "webhook.js",
                    Type: "GetMZRPGPendingOutfitsCount"
                }]
                shareData(dataToSend)
                await WaitForMessage("MZRPGPendingOutfitsCountResponse")
                DiscordPingLine += ":shirt: Pending Outfit Notifs, Sync Requests: `" + currentMZRPGPendingOutfitsCount + "`\n\n"
            }

            if (validPing) {
                DiscordPingLine += ":globe_with_meridians: Discord Ping: `" + (messageReceivedTime - messageSendingTime) + "ms`"
            } else {
                DiscordPingLine += ":x: **Discord Ping:** `Failed; Timeout after 5s`"
            }

            if (response.Payload.Success) {
                RobloxPingLine += ":video_game: Roblox API Ping: `" + robloxPing + "`"
            } else {
                RobloxPingLine += ":x: **Roblox API Ping:** `" + robloxPing + "`"
            }

            FrameworkPingLine += ":gear: Framework Ping: `" + (frameworkReceivedTime - frameworkSendingTime) + "ms`"
            message.channel.send({ content: ":ping_pong: ..Pong!\n\n" + DiscordPingLine + "\n" + RobloxPingLine + "\n" + FrameworkPingLine + "\n-# Hosting on: " + process.env.HOSTING })
            break;
        }
    }
}

client.on('messageCreate', async (message) => {
    // Ignore messages from bots
    if (!message.content.startsWith(botPrefix)) return;
    if (message.author.bot) return;

    //console.log(`New message in #${message.channel.name}:`);
    //console.log(`Author: ${message.author.tag}`);
    //console.log(`Content: ${message.content}`);

    // You can also check for attachments
    //if (message.attachments.size > 0) {
    //  console.log('Attachments:', message.attachments.map(a => a.url));
    //}
    try {
        await messageHandler(message)
    } catch (e) {
        console.warn("Error occured while handling message: " + e)
        try {
            await message.channel.send(":x: An error occured while processing the message. Please review the logs")
        } catch (e) {
            console.warn(e)
        }
    }
});

//START
client.login(process.env.TOKEN); //log in as bot

// Receive script messages

async function handleSharedData(data) {
    await botOnline

    //console.log(data)
    //console.log(MessageListeners)

    if (!(MessageListeners[data.Type] == null || MessageListeners[data.Type] == undefined)) {
        MessageListeners[data.Type].forEach((value) => {
            //console.log(value)
            value(data)
        });
        MessageListeners[data.Type] = []
    }

    if (data.MessageTo == "discordbot.js") {
        switch (data.Type) {
            case "Embed": {
                return new Promise(async (resolve, reject) => {
                    let guildId = data.Payload.ServerToSendTo
                    let channelId = data.Payload.ChannelToSendTo
                    let extraText = data.Payload.Text
                    let embedable = data.Payload.Embed
                    let embed = embedMessage(embedable)

                    let imagePaths = data.Payload.Images || []
                    let deleteAfter = data.Payload.DeleteImagesAfterSending

                    let existingPaths = []
                    for (const filePath of imagePaths) {
                        try {
                            await promiseAccess(filePath, "F_OK")
                            existingPaths.push(filePath)
                        } catch {
                            console.warn(`[Embed] Skipping missing image file: ${filePath}`)
                        }
                    }

                    let attachments = existingPaths.map(p => new AttachmentBuilder(p, { name: path.basename(p) }))

                    let guild = await client.guilds.fetch(guildId);
                    let channel = await guild.channels.fetch(channelId);

                    let sendOptions = { embeds: [embed], files: attachments }
                    if (extraText !== null) {
                        sendOptions.content = extraText
                    }

                    try {
                        await channel.send(sendOptions);
                    } catch (err) {
                        console.error("Failed to send embed:", err);
                        reject("Failed to send embed:", err);
                    } finally {
                        if (deleteAfter) {
                            for (const filePath of existingPaths) {
                                removeFile(filePath);
                            }
                        }
                    }
                    resolve()
                })
                break;
            }

            case "Message": {
                let guildId = data.Payload.ServerToSendTo
                let channelId = data.Payload.ChannelToSendTo
                let messageString = data.Payload.Message

                if (messageString == null || messageString == undefined) {
                    messageString = "`null` message.\n__Traceback:__ " + getStackTrace().join('\n')
                }

                let guild = await client.guilds.fetch(guildId);
                let channel = await guild.channels.fetch(channelId);

                await channel.send({ content: messageString });
                break;
            }

            case "MZRPGPendingOutfitsCountResponse": {
                currentMZRPGPendingOutfitsCount = data.Payload.Count
                break;
            }
        }
    }
}

process.on('message', (data) => {
    //console.log("Received on Discord")
    handleSharedData(data)
});

process.on('exit', async () => {
    //logout from discord client
    await client.logout();
    client.destroy();
})

//shareData("hiii")