//things to be imported via the init function
var shared

function init(sharedTable) {
  shared = sharedTable
}

var defaultFooter = "Skynet Clans • Version " + process.env.VERSION + " • Hosting on: " + process.env.HOSTING
var imageSize = process.env.USEHIGHQUALITYIMAGES == "true" ? 420 : 150

var pendingSyncingRequests = {
  MZRPG: [],
  MZRPGTEMP: [],
  TEST: [],
}

var pendingSyncingResponses = {
  MZRPG: [],
  MZRPGTEMP: [],
  TEST: [],
}

var pendingNewOutfits = []

var QueuedMessages = []
var AwaitingResponses = new Map() //keyed by UUIDs created here

function makeAwaitingResponse(discordStuff, functionToRun) {
  let id = crypto.randomUUID();
  AwaitingResponses.set(id, functionToRun)

  return id
}

function OutfitDeleteRequest(outfitId, discordStuff) {
  let id = makeAwaitingResponse(discordStuff, (returnedData) => {
    let textToSend

    if (returnedData.Success) {
      textToSend = "<@" + discordStuff[2] + ">; successfully deleted outfit `" + outfitId + "`!"
    } else {
      textToSend = "<@" + discordStuff[2] + ">; an error occured while deleting `" + outfitId + "`; `" + returnedData.Error.Message + "`"
    }

    let dataToSend = [
      {
        MessageTo: "discordbot.js",
        Type: "Message",
        Payload: {
          ServerToSendTo: discordStuff[0],
          ChannelToSendTo: discordStuff[1],
          Message: textToSend,
        },
      }
    ]

    shared.shareData(dataToSend)
  })

  QueuedMessages.push({
    gameId: "MZRPG",
    messageType: "outfitDeleteRequest",
    payload: { OutfitId: outfitId, ReturnID: id },
  })
}

async function OutfitsLookupRequest(user, discordStuff, ownedOutfitsOnly) {
  let userName
  let userId

  let origUsername = userName
  let origUserId = userId

  //console.log(user, discordStuff)

  if (shared.getUserType(user) == "userId") {
    userId = user
    userName = await shared.getRobloxUsername(user)
  } else {
    userName = user
    userId = await shared.getRobloxUserId(user)
  }

  //console.log(userName, userId)

  if (userId == null || userId === "#HTTPERROR" || userId === "#USERNOTFOUND" || userName == null || userName === "N/A") {
    //console.log(discordStuff[0], discordStuff[1])
    shared.shareData([{
      MessageTo: "discordbot.js",
      Type: "Message",
      Payload: {
        ServerToSendTo: discordStuff[0],
        ChannelToSendTo: discordStuff[1],
        Message: "<@" + discordStuff[2] + "> User `" + origUsername + "`/ `" + origUserId + "` does not exist! Please provide a UserId or double check the spelling. Values: `" + userId + " " + userName + "`",
      },
    }])
    return
  }

  let id = makeAwaitingResponse(discordStuff, (returnedData) => {
    let textToSend

    if (returnedData.Success) {
      let wentThroughOutfits = false

      returnedData.Outfits.forEach(outfit => {
        wentThroughOutfits = true
        outfit.LookedUp = true
        outfit.LookedUpOriginChannel = discordStuff[1]
        outfit.LookUper = discordStuff[2]
        outfit.OutfitNum = returnedData.Outfits.indexOf(outfit) + 1
        outfit.MaxNum = returnedData.Outfits.length
        //outfit.UserId = userId
        //outfit.Username = userName

        pendingNewOutfits.push(outfit)
      });

      if (wentThroughOutfits) {
        textToSend = "<@" + discordStuff[2] + ">; favourite outfits lookup for user `" + userName + "` finished!\nFound **" + returnedData.Outfits.length + "** outfits, please wait for them to be sent here.."
      } else {
        textToSend = "<@" + discordStuff[2] + ">; " + userName + " has no favourited or created outfits saved."
      }
    } else {
      textToSend = "<@" + discordStuff[2] + ">; an error occured while looking up `" + userId + "`; `" + returnedData.Error.Message + "`"
    }

    let dataToSend = [
      {
        MessageTo: "discordbot.js",
        Type: "Message",
        Payload: {
          ServerToSendTo: discordStuff[0],
          ChannelToSendTo: discordStuff[1],
          Message: textToSend,
        },
      }
    ]

    shared.shareData(dataToSend)
  })

  QueuedMessages.push({
    gameId: "MZRPG",
    messageType: "outfitsLookupRequest",
    payload: { UserId: userId, ReturnID: id, OwnedOutfitsOnly: ownedOutfitsOnly },
  })
}

async function SeriousRPRequest(user, discordStuff) {
  let userName
  let userId

  //console.log(user, discordStuff)
  if (shared.getUserType(user) == "userId") {
    userId = user
    userName = await shared.getRobloxUsername(user)
  } else {
    userName = user
    userId = await shared.getRobloxUserId(user)
  }

  //console.log(userName, userId)

  if (userId == null || userId === "#HTTPERROR" || userId === "#USERNOTFOUND" || userName == null || userName === "N/A") {
    //console.log(discordStuff[0], discordStuff[1])
    shared.shareData([{
      MessageTo: "discordbot.js",
      Type: "Message",
      Payload: {
        ServerToSendTo: discordStuff[0],
        ChannelToSendTo: discordStuff[1],
        Message: "<@" + discordStuff[2] + "> Your roblox user was not found, please verify or ask to be verified by staff."
      },
    }])
    return
  }

  let id = makeAwaitingResponse(discordStuff, (returnedData) => {
    if (returnedData.Success) {
      let dataToSend = [
        {
          MessageTo: "discordbot.js",
          Type: "Message",
          Payload: {
            ServerToSendTo: discordStuff[0],
            ChannelToSendTo: discordStuff[1],
            Message: "<@" + discordStuff[2] + "> verified successfully! You may now join the SeriousRP server.",
          },
        }
      ]

    shared.shareData(dataToSend)
  }})

  QueuedMessages.push({
    gameId: "MZRPG",
    messageType: "seriousRP",
    payload: { UserId: userId, ReturnID: id, },
  })
}

function AssetBlockAdd(assetId, discordStuff) {
  let id = makeAwaitingResponse(discordStuff, "<@" + discordStuff[2] + ">; successfully added asset `" + assetId + "` to blocklist!")

  QueuedMessages.push({
    gameId: "MZRPG",
    messageType: "assetBlockAddRequest",
    payload: { AssetId: assetId, ReturnID: id },
  })
}

function RTBFRequest(user, discordStuff) {
  let id = makeAwaitingResponse(discordStuff, (returnedData) => {
    let textToSend

    if (returnedData.Success) {
      textToSend = "<@" + discordStuff[2] + ">; RTBF'ed user `" + user + "` successfully. All datastore data for this user is deleted."
    } else {
      textToSend = "<@" + discordStuff[2] + ">; an error occured while RTBF'ing `" + user + "`; `" + returnedData.Error.Message + "`"
    }

    let dataToSend = [
      {
        MessageTo: "discordbot.js",
        Type: "Message",
        Payload: {
          ServerToSendTo: discordStuff[0],
          ChannelToSendTo: discordStuff[1],
          Message: textToSend,
        },
      }
    ]

    shared.shareData(dataToSend)
  })

  QueuedMessages.push({
    gameId: "MZRPG",
    messageType: "rtbfRequest",
    payload: { UserId: user, ReturnID: id },
  })
}

const gotExports = {
  OutfitDeleteRequest: OutfitDeleteRequest,
  OutfitsLookupRequest: OutfitsLookupRequest,
  SeriousRPRequest: SeriousRPRequest,
  AssetBlockAdd: AssetBlockAdd,
  RTBFRequest: RTBFRequest,
  GetPendingOutfitsCount: function () {
    return pendingNewOutfits.length + pendingSyncingRequests.MZRPG.length + pendingSyncingRequests.MZRPGTEMP.length + pendingSyncingResponses.MZRPG.length + pendingSyncingResponses.MZRPGTEMP.length
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function webhook(body, response) {
  let responseBody = []

  function makeResponse(bool, message, id, payload) {
    let theResponse = {
      id: id,
      status: bool ? 200 : 400,
      responseStatus: bool ? 'OK' : 'BAD REQUEST',
      message: message,
      payload: payload,
    }

    //let arraylength = responseBody.length
    //let newResponse = { ...theResponse }
    //newResponse.message = message
    //newResponse.id = id
    //newResponse.payload = { ...payload }
    responseBody.push(theResponse)
    //responseBody[arraylength + 1] = newResponse
  }

  let payload = body.payload //requests will be sent every 2 seconds, so they'll be in a dictionary called payload

  for (const [, value] of Object.entries(payload)) {
    const payload2 = value.payload
    switch (value.requestType) {
      case "heartbeat": {
        makeResponse(true, "", value.id, {})
        break;
      }

      case "serverSyncRequest": {
        const newSyncRequest = {
          UserId: payload2.UserId,
          Outfits: payload2.Outfits,
          ToGame: payload2.ToGame,
        }

        const existingIndex = pendingSyncingRequests[payload2.ToGame].findIndex(response => response.UserId === newSyncRequest.UserId);

        if (existingIndex !== -1) {
          pendingSyncingRequests[payload2.ToGame].splice(existingIndex, 1);
        }

        //console.log(payload2)
        pendingSyncingRequests[payload2.ToGame].push(newSyncRequest)

        makeResponse(true, "", value.id, {})
        break;
      }

      case "serverSyncResponse": {
        let newSyncResponse = {
          UserId: payload2.UserId,
          Outfits: payload2.Outfits,
          ToGame: payload2.ToGame, //NOT equal to the same game
        }

        pendingSyncingResponses[payload2.ToGame].push(newSyncResponse)

        makeResponse(true, "", value.id, {})
        break;
      }

      case "newOutfitCreated": {
        let outfitId = payload2.OutfitId

        const existingIndex = pendingNewOutfits.findIndex(response => response.OutfitId === outfitId);

        if (existingIndex !== -1) {
          pendingNewOutfits.splice(existingIndex, 1);
        }

        //console.log(payload2)
        pendingNewOutfits.push(payload2)

        makeResponse(true, "", value.id, {})
        break;
      }

      case "outfitsLookupResponse": {
        //console.log("oi", payload2, QueuedMessages)
        if (AwaitingResponses.has(payload2.ReturnID)) {
          AwaitingResponses.get(payload2.ReturnID)(payload2)
          AwaitingResponses.delete(payload2.ReturnID)
        }
        break;
      };

      case "outfitDeleteResponse": {
        //console.log("oi", payload2, QueuedMessages)
        if (AwaitingResponses.has(payload2.ReturnID)) {
          AwaitingResponses.get(payload2.ReturnID)(payload2)
          AwaitingResponses.delete(payload2.ReturnID)
        }
        break;
      };

      case "seriousRPResponse": {
        //console.log("oi", payload2, QueuedMessages)
        if (AwaitingResponses.has(payload2.ReturnID)) {
          AwaitingResponses.get(payload2.ReturnID)(payload2)
          AwaitingResponses.delete(payload2.ReturnID)
        }
        break;
      };

      case "rtbfResponse": {
        //console.log("oi", payload2, QueuedMessages)
        if (AwaitingResponses.has(payload2.ReturnID)) {
          AwaitingResponses.get(payload2.ReturnID)(payload2)
          AwaitingResponses.delete(payload2.ReturnID)
        }
        break;
      };

      case "moderation": {
        let requesttype = payload2.requestType
        switch (requesttype) {
          case "modcall": {
            //console.log(payload)       
            let modcallpayload = payload2.payload
            let reporteduser = modcallpayload.reporteduser //the user that as reported
            let reportinguser = modcallpayload.reportinguser //the user that reported
            let reportreason = modcallpayload.reportreason //the reason for reporting
            //let isFlagged = modcallpayload.isFlagged
            let game = modcallpayload.game //used to indicate the game
            let placeid = modcallpayload.placeid
            let jobid = modcallpayload.jobid
            //let suspicionpercent = modcallpayload.suspicionpercent
            //let reportdetails = modcallpayload.reportdetails //which mod joined
            let reportingusername
            let reportinguserid
            let reportedusername
            let reporteduserid
            let gamename
            //let gamekeyname
            //let gameid

            for (const [key, value] of Object.entries(reportinguser)) {
              reportingusername = value
              reportinguserid = key
            }

            for (const [key, value] of Object.entries(reporteduser)) {
              reportedusername = value
              reporteduserid = key
            }

            for (const value of Object.values(game)) {
              gamename = value
              //gamekeyname = key
            }

            shared.addToCacheUsernameByUserID(reporteduserid, reportedusername);
            shared.addToCacheUserIDByUsername(reportedusername, reporteduserid);

            shared.addToCacheUsernameByUserID(reportinguserid, reportingusername);
            shared.addToCacheUserIDByUsername(reportingusername, reportinguserid);

            let newEmbed = {
              ["title"]: ":loudspeaker: Modcall",
              ["footer"]: defaultFooter,
              ["image"]: await shared.getRobloxAvatarPic(reporteduserid, imageSize, "avatar"),
              ["thumbnail"]: await shared.getRobloxAvatarPic(reportinguserid, 150, "avatar-headshot"),
              ["color"]: 0x990000,
              ["description"]: "From: " + gamename,
              ["fields"]: [
                { name: ":name_badge: Reported User", value: "**[" + reportedusername + "](https://www.roblox.com/users/" + reporteduserid + "/profile)** (" + reporteduserid + ")", inline: true },
                //{name: ":pencil: `group`", value: groupid, inline: true},
                { name: ":shield: Reporting User", value: "||[" + reportingusername + "](https://www.roblox.com/users/" + reportinguserid + "/profile) (" + reportinguserid + ") ||", inline: true },
                //{name: ":warning: EASI / ~~TASE~~ Flagged", value: isFlagged},
                { name: ":pager: Report Reason", value: reportreason },
                //{name: ":triangular_flag_on_post: Suspicion Meter", value: "**" + suspicionpercent + "%**", inline: true},
                //{name: ":globe_with_meridians: Translation", value: translatedText},
                { name: ":link: Join Link 1", value: "[Launch & autojoin (1)](https://www.roblox.com/games/start?placeId=" + placeid + '&launchData={"ReportJobId":"' + jobid + '"})', inline: true },
                { name: ":link: Join Link 2", value: "[Launch & autojoin (2)](https://www.roblox.com/games/" + placeid + "/MZRPG?serverJobId=" + jobid + ")", inline: true },
                { name: ":postbox: Server's JobId", value: "`" + jobid + "`" }
              ]
            }

            let dataToSend = [
              {
                MessageTo: "discordbot.js",
                Type: "Embed",
                Payload: {
                  ServerToSendTo: "1540111553456504912",
                  ChannelToSendTo: "1515770408584872026",
                  Embed: newEmbed,
                  Text: "<@&1293245227376574686> " + reportedusername + " (" + reporteduserid + ")",
                },
              }
            ]
            shared.shareData(dataToSend)

            break;
          }

          case "logging": {
            const modcallpayload = payload2.payload
            const game = modcallpayload.game //used to indicate the game
            const commands = modcallpayload.commands
            const jobid = modcallpayload.jobid
            //let reportdetails = modcallpayload.reportdetails //which mod joined

            let text = ""
            let gamename
            //let gameid

            for (const [, value] of Object.entries(game)) {
              gamename = value
            }

            let brokenLoop = -1
            for (const [key, value] of Object.entries(commands)) {
              let playerName = value[0]
              if ((playerName == null || playerName == undefined || playerName == "") && value[2] != null && value[2] != undefined) {
                playerName = await shared.getRobloxUsername(value[2])
              }

              let tempText = text + "**[" + playerName + "]** " + value[1] + "\n"
              if (tempText.length > 1024) {
                brokenLoop = key
                break;
              } else {
                text = tempText
              }
            }

            //if (brokenLoop != -1) {

            //}


            const newEmbed = {
              ["title"]: ":minidisc: Logs",
              ["footer"]: defaultFooter,
              ["color"]: 0x006080,
              ["description"]: "From: " + gamename,
              ["fields"]: [
                { name: ":floppy_disk: Commands", value: text },
                { name: ":postbox: Server's JobId", value: "`" + jobid + "`" },
              ]
            }

            if (brokenLoop != -1) {
              newEmbed.fields = [
                { name: ":floppy_disk: Commands", value: text },
                { name: ":postbox: Server's JobId", value: "`" + jobid + "`" },
                { name: ":warning: Warning", value: "Not enough embed space for entire command list." }
              ]
            }

            const dataToSend = [
              {
                MessageTo: "discordbot.js",
                Type: "Embed",
                Payload: {
                  ServerToSendTo: "1540111553456504912",
                  ChannelToSendTo: "1546139284401168466",
                  Embed: newEmbed
                },
              }
            ]

            shared.shareData(dataToSend)
            break;
          }

          case "anticheatlogging": {
            const modcallpayload = payload2.payload
            const game = modcallpayload.game //used to indicate the game
            const userId = modcallpayload.userId
            const username = modcallpayload.username
            const caseNum = modcallpayload.case
            const reason = modcallpayload.reason
            const extras = modcallpayload.extras
            //let reportdetails = modcallpayload.reportdetails //which mod joined

            let gamename
            //let gameid

            for (const [, value] of Object.entries(game)) {
              gamename = value
            }

            shared.addToCacheUsernameByUserID(userId, username);
            shared.addToCacheUserIDByUsername(username, userId);


            const newEmbed = {
              ["title"]: ":hammer: Anticheat Log",
              ["thumbnail"]: await shared.getRobloxAvatarPic(userId, 150, "avatar-headshot"),
              ["footer"]: defaultFooter,
              ["color"]: extras?.customColor ?? 0x600080,
              ["description"]: "From: " + gamename,
              ["fields"]: [
                { name: ":name_badge: User", value: "**[" + username + "](https://www.roblox.com/users/" + userId + "/profile)** (" + userId + ")" },
                { name: ":pager: Case", value: "`" + caseNum + "`", inline: true },
                { name: ":notepad_spiral: Reason", value: reason, inline: true },
              ]
            }

            const dataToSend = [
              {
                MessageTo: "discordbot.js",
                Type: "Embed",
                Payload: {
                  ServerToSendTo: "1540111553456504912",
                  ChannelToSendTo: "1550483616730185820",
                  Text: username + " (" + userId + ")",
                  Embed: newEmbed
                },
              }
            ]

            if (extras != null) {
              if (extras.kicked) {
                shared.shareData(structuredClone(dataToSend))
              }

              if (extras.logs != null) {
                newEmbed.fields.push({ name: ":floppy_disk: Console Logs", value: extras.logs })
              }

              dataToSend[0].Payload.ServerToSendTo = "719673864111652936"
              dataToSend[0].Payload.ChannelToSendTo = "1400985463162142832"
              setTimeout(() => shared.shareData(dataToSend), 1000)
            } else {
              shared.shareData(dataToSend)
            }
            break;
          }
        }
        break;
      }
    }
  }

  if (!(body.Capabilities == undefined || body.Capabilities == null)) {
    const maximumAmount = 5
    let currentAmount = 0

    const responses = pendingSyncingResponses[body.FromGame] ?? []
    while (responses.length > 0 && currentAmount < maximumAmount) {
      makeResponse(true, "syncResponse", -1, responses.shift())
      currentAmount++
    }

    const requests = pendingSyncingRequests[body.FromGame] ?? []
    while (requests.length > 0 && currentAmount < maximumAmount) {
      makeResponse(true, "syncRequest", -1, requests.shift())
      currentAmount++
    }

    const maximumOutfitOrders = 2
    let currentOutfitOrders = 0

    if (body.Capabilities["OutfitModerationToolsHOTFIX1"]) {
      let remaining = []

      for (const message of QueuedMessages) {
        if (message.gameId == body.FromGame && (message.messageType == "outfitDeleteRequest" || message.messageType == "outfitsLookupRequest") && currentOutfitOrders < maximumOutfitOrders) {
          currentOutfitOrders += 1
          makeResponse(true, message.messageType, -1, message.payload)
        } else {
          remaining.push(message)
        }
      }

      QueuedMessages.length = 0
      QueuedMessages.push(...remaining)
    }

    if (body.Capabilities["RTBFHandler"]) {
      let remaining = []

      for (const message of QueuedMessages) {
        if (message.gameId == body.FromGame && message.messageType == "rtbfRequest") {
          makeResponse(true, message.messageType, -1, message.payload)
        } else {
          remaining.push(message)
        }
      }

      QueuedMessages.length = 0
      QueuedMessages.push(...remaining)
    }

    if (body.Capabilities["SeriousRP"]) {
      let remaining = []

      for (const message of QueuedMessages) {
        if (message.gameId == body.FromGame && message.messageType == "seriousRP") {
          makeResponse(true, message.messageType, -1, message.payload)
        } else {
          remaining.push(message)
        }
      }

      QueuedMessages.length = 0
      QueuedMessages.push(...remaining)
    }
  }

  //console.log(body.FromGame)
  response.status(200).send(responseBody)
  responseBody = []
}

setInterval(() => {
  let syncRequests = pendingSyncingRequests.MZRPG.length + pendingSyncingRequests.MZRPGTEMP.length
  let syncResponses = pendingSyncingResponses.MZRPG.length + pendingSyncingResponses.MZRPGTEMP.length

  if (syncRequests > 0 || syncResponses > 0) {
    const now = new Date();

    // Extract values with zero‑padding
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    console.log(hours + ":" + minutes + ":" + seconds + " - Pending - Sync Requests: " + syncRequests + " | Sync Responses: " + syncResponses)
  }
}, 1000 * 60 * 10);

var isActivelySendingOutfits = false
var loopIsBusy = false

var poolOfOutfitChannels = ["1545359563744616510", "1550483057868406784", "1550483094287556698"];
var currentOutfitChannel = -1;

setInterval(async () => {
  if (pendingNewOutfits.length <= 0) {
    if (isActivelySendingOutfits && !loopIsBusy) {
      isActivelySendingOutfits = false;
      console.log("Finished notifying about new outfits");
    }
    return; // nothing to do, don't fall through to the busy check pointlessly
  }

  if (loopIsBusy) {
    return;
  }
  loopIsBusy = true;

  try {
    if (!isActivelySendingOutfits) {
      isActivelySendingOutfits = true;
      console.log("Notifying new outfits");
    }

    while (pendingNewOutfits.length > 0) {
      let timeStart = Date.now();
      let payload2 = pendingNewOutfits.shift();
      //console.log(payload2)
      let outfitName = payload2.OutfitName;
      let outfitId = payload2.OutfitId;
      let assets = payload2.OutfitAssets;

      let isOutfitPrivate = payload2.IsOutfitPrivate ? "Yes" : "No";
      let userId = payload2.UserId;
      let username = payload2.Username;

      let isLookedUpOutfit = payload2.LookedUp
      let lookedUpOriginChannel = payload2.LookedUpOriginChannel
      let flagReason = payload2.FlagReason

      let text = "";
      let brokenLoop = false;

      shared.addToCacheUsernameByUserID(userId, username);
      shared.addToCacheUserIDByUsername(username, userId);

      const {
        files: imageFiles,
        failed: imageLoadingFailed,
        requested
      } = await shared.loadRobloxImagesOfAssets(Object.values(assets).map(v => v[1]));

      if (requested) await sleep(1000);

      for (const value of Object.values(assets)) {
        let tempText = text + "- [" + value[0] + "](https://www.roblox.com/catalog/" + value[1] + "/)\n";
        if (tempText.length > 1024) {
          brokenLoop = true;
          break;
        } else {
          text = tempText;
        }
      }

      let timeEnd = Date.now();

      let chosenChannel;

      if (flagReason != undefined && flagReason != null) {
        chosenChannel = "1550483616730185820"
      } else {
        if (!isLookedUpOutfit) {
          currentOutfitChannel += 1;

          if (poolOfOutfitChannels[currentOutfitChannel] === undefined) {
            currentOutfitChannel = 0;
          }

          chosenChannel = poolOfOutfitChannels[currentOutfitChannel]
        } else {
          chosenChannel = lookedUpOriginChannel
        }
      }



      let newEmbed = {
        title: ":shirt: New Outfit",
        footer: defaultFooter + " • Took " + (timeEnd - timeStart) + "ms",
        thumbnail: await shared.getRobloxAvatarPic(userId, 150, "avatar-headshot"),
        color: 0xBF5C00,
        description: ":pencil: Name: `" + outfitName + "`\n:pager: OutfitId: `" + outfitId + "`",
        fields: [
          { name: ":closed_lock_with_key: Is outfit private?", value: isOutfitPrivate },
          { name: ":billed_cap: Attachments list", value: text }
        ]
      };

      if (brokenLoop) {
        newEmbed.fields.push({ name: ":warning: Warning", value: "Not enough embed space for entire attachment list." });
      }
      if (imageLoadingFailed) {
        newEmbed.fields.push({ name: ":warning: Warning", value: "Failed to load one or more images." });
      }

      let textToSend = "`" + outfitName + "` by [" + username + "](https://www.roblox.com/users/" + userId + "/profile) (" + userId + ")"
      if (payload2.OutfitNum != undefined && payload2.OutfitNum == payload2.MaxNum) {
        textToSend = "# LAST OUTFIT\n" + textToSend
      }
      if (flagReason != undefined && flagReason != null && flagReason != "") {
        textToSend = "# FLAGGED: " + flagReason + "\n" + textToSend
      }

      let dataToSend = [
        {
          MessageTo: "discordbot.js",
          Type: "Embed",
          Payload: {
            ServerToSendTo: "1540111553456504912",
            ChannelToSendTo: chosenChannel,
            Embed: newEmbed,
            Images: imageFiles,
            DeleteImagesAfterSending: false,
            Text: textToSend,
          },
        }
      ];

      try {
        await shared.shareData(dataToSend);
      } catch (err) {
        console.warn(`Failed to send outfit ${outfitId}:`, err);
        // decide: continue to next outfit, or re-queue payload2, your call
      }
    }
  } finally {
    loopIsBusy = false;
  }
}, 100);

module.exports = {
  init: init,
  webhook: webhook,
  exports: gotExports
}