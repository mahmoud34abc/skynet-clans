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
    let stack;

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

client.rest.on("rateLimited", info => console.warn("Rate limited:", info))

async function sendMessage(client, { guildId, channelId, content, embed, files = [] }) {
    const attachments = [...files]
    const toFile = (text, name) =>
        attachments.push(new AttachmentBuilder(Buffer.from(String(text), "utf8"), { name }))

    const options = {}

    if (content) {
        if (content.length > 2000) toFile(content, "message.txt")
        else options.content = content
    }

    if (embed) {
        const safe = structuredClone(embed)

        if (safe.description?.length > 4096) {
            toFile(safe.description, "description.txt")
            safe.description = "See description.txt"
        }

        safe.fields?.forEach((field, i) => {
            const value = convertToString(field.value ?? "") || "N/A"
            if (value.length > 1024) {
                toFile(value, `field-${i + 1}.txt`)
                field.value = `See field-${i + 1}.txt`
            } else {
                field.value = value
            }
        })

        options.embeds = [embedMessage(safe)]
    }

    options.files = attachments

    const guild = await client.guilds.fetch(guildId)
    const channel = await guild.channels.fetch(channelId)
    return channel.send(options)
}

// Send script messages
function shareData(data) {
    //console.log("Sent from Discord")
    process.send(data);
}

function convertToString(value) {
    let valueType = typeof (value)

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
        for (const [key, value] of Object.entries(details)) {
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
                        let localValue = value[key]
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

    let embed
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
            let sent = false

            setTimeout(() => {
                if (!sent) {
                    if (!brokenTyping) {
                        brokenTyping = true
                        console.warn("Discord typing indicator is not responding, opting to using messages instead..")

                        brokenTypingInterval = setInterval(async () => {
                            if (!brokenTyping) { return }

                            let worked = await sendMessageTyping(Channel, true)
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
    let member = message.member
    let messageContent = message.content

    let args = messageContent.trim().split(/ +/g);
    let cmd = args[0].slice(botPrefix.length).toLowerCase();

    switch (cmd) {
        case "gameban": {
            let allowedRoles = ["719857755036581908", "719857778675417098", "727939786815569981", "1282069297186865152", "1291525088159727737", "720057768459108425"]
            //let allowedRoles = []
            let allowed = false

            for (const roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!",
                })
                return
            }

            if (args[1] == null | args[2] == null | args[3] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `[c!gameban <userId/userName> <gameName> <banType> [banReason>]`"
                })
                return
            }

            let raw = args[3].toLowerCase();
            let numbers = raw.match(/-?\d+(\.\d+)?/g);
            let value = numbers ? parseFloat(numbers[0]) : 0;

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

            let banReason = ""
            let skip = 0
            for (const word of args) {
                if (skip > 3) {
                    //console.log(word);
                    banReason = banReason + word + " "
                }
                skip = skip + 1
            }

            if (banReason == "") {
                banReason = "No reason provided"
            }

            let issuedBy = member.displayName + " (" + member.user.id + ")"

            let dataToSend = [{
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
            let allowedRoles = ["726746155970461769", "727940388765040650", "719857755036581908", "719857778675417098", "727939786815569981", "1282069297186865152", "1291525088159727737", "720057768459108425"]
            //let allowedRoles = []
            let allowed = false
            for (let roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!"
                });
                return
            }

            if (args[1] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `c!viewban <userId/userName> <gameName>`"
                });
                return
            }

            let dataToSend = [{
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
            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: ":clock3: Sending command to game.. This may take a while."
            })
            break;
        }

        case "adonis": {
            let adonisCommandToSend = messageContent.split(botPrefix + cmd + " ")[1];

            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: ":clock3: Sending global adonis command to game.. This may take a while."
            })
            break;
        }

        case "deleteoutfit": {
            let allowedRoles = ["1543230108125372557"]
            //let allowedRoles = []
            let allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (let roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!"
                })
                return
            }

            if (args[1] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `c!deleteoutfit <outfitId>`"
                })
                return
            }

            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: "Queued delete for `" + args[1] + "`, it may take up to 5 minutes to receive a response!"
            })
            break;
        }

        case "lookupuseroutfits": {
            let allowedRoles = ["1543230108125372557"]
            //let allowedRoles = []
            let allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (let roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!"
                })
                return
            }

            if (args[1] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `c!lookupuseroutfits <userId/userName>`"
                })
                return
            }

            let ownedOutfitsOnly = false
            let firstLetter = "f"

            if (args[2] !== null && args[2] !== undefined) {
                args[2] = args[2].toLowerCase()
                firstLetter = args[2].charAt(0)
            }

            if (firstLetter == "t" || firstLetter == "o" || (args[2] !== null && args[2] !== undefined && (args[2].toLowerCase() == "owned" || args[2].toLowerCase() == "true"))) {
                ownedOutfitsOnly = true
            }

            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: "Queued outfits lookup for user `" + args[1] + "` with `ownedOutfitsOnly` set to `" + ownedOutfitsOnly + "`.\nIt may take up to 5 minutes to receive a response!"
            }
            )
            break;
        }

        case "blockasset": {
            let bypass = true
            if (bypass) {
                break;
            }

            let allowedRoles = ["1543230108125372557"]
            //let allowedRoles = []
            let allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (let roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!"
                })
                return
            }

            if (args[1] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `c!blockasset <assetId>`"
                })
                return
            }

            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: "Queued asset block for `" + args[1] + "`, it may take up to 5 minutes to receive a response!"
            })
            break;
        }

        case "rtbf": {
            let allowedRoles = ["1543230520186642462"]
            //let allowedRoles = []
            let allowed = false

            if (message.guildId != "1540111553456504912") {
                return
            }

            for (let roleId of allowedRoles) {
                if (member.roles.cache.has(roleId)) {
                    allowed = true
                    break
                }
            }

            if (allowed !== true) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "You do not have permission to use this command!"
                })
                return
            }

            if (args[1] == null) {
                sendMessage(client, {
                    guildId: message.guild.id,
                    channelId: message.channel.id,
                    content: "Missing arguements! `c!rtbf <userId>`"
                })
                return
            }

            let dataToSend = [{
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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: "Queued RTBF request for user `" + args[1] + "`.\nIt may take up to 5 minutes to receive a response!"
            }
            )
            break;
        }

        case "ping": {
            let messageSendingTime = Date.now()
            //let orgMsg = await message.channel.send({ content: ":ping_pong: Ping.."})
            let validPing = await sendMessageTyping(message.channel);
            let messageReceivedTime = Date.now();

            let dataToSend = [{
                MessageTo: "webhook.js",
                Type: "Ping",
                Payload: {}
            }]

            let frameworkSendingTime = Date.now()
            shareData(dataToSend)
            await WaitForMessage("Pong")
            let frameworkReceivedTime = Date.now()

            dataToSend = [{
                MessageTo: "webhook.js",
                Type: "RobloxAPIPing"
            }]

            shareData(dataToSend)
            let response = await WaitForMessage("RobloxAPIPong")
            let robloxPing = response.Payload.Ping
            //console.log("got roblox api ping")

            let DiscordPingLine = ""
            let RobloxPingLine = ""
            let FrameworkPingLine = ""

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
            sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: ":ping_pong: ..Pong!\n\n" + DiscordPingLine + "\n" + RobloxPingLine + "\n" + FrameworkPingLine + "\n-# Hosting on: " + process.env.HOSTING
            })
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
            await sendMessage(client, {
                guildId: message.guild.id,
                channelId: message.channel.id,
                content: ":x: An error occured while processing the message. Please review the logs"
            })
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

                    try {
                        await sendMessage(client, {
                            guildId, channelId,
                            content: extraText,
                            embed: embedable,
                            files: attachments
                        })
                        resolve()
                    } catch (err) {
                        console.error("Failed to send embed:", err)
                        reject(err)
                    } finally {
                        if (deleteAfter) existingPaths.forEach(removeFile)
                    }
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

                await sendMessage(client, {
                    guildId, channelId,
                    content: messageString,
                })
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
    handleSharedData(data).catch(err => console.error("handleSharedData failed:", data?.Type, err))
})

process.on('exit', async () => {
    //logout from discord client
    await client.logout();
    client.destroy();
})

//shareData("hiii")