//things to be imported via the init function
var shared

function init(sharedTable) {
  shared = sharedTable
}

var defaultFooter = "Skynet Clans • Version " + process.env.VERSION + " • Hosting on: " + process.env.HOSTING
var imageSize = process.env.USEHIGHQUALITYIMAGES == "true" ? 420 : 150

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
    //if (key == "requestType") {
    //    console.log(value)
    //}
    let payload2 = value.payload
    switch (value.requestType) {
      case "heartbeat": {
        makeResponse(true, "", value.id, {})
        break;
      }

      case "moderation": {
        let requesttype = payload2.requestType
        switch (requesttype) {
          case "modcall": {
            //console.log(payload)       
            const modcallpayload = payload2.payload
            const reporteduser = modcallpayload.reporteduser //the user that as reported
            const reportinguser = modcallpayload.reportinguser //the user that reported
            const reportreason = modcallpayload.reportreason //the reason for reporting
            const isFlagged = modcallpayload.isFlagged
            const game = modcallpayload.game //used to indicate the game
            const jobid = modcallpayload.jobid
            const suspicionpercent = modcallpayload.suspicionpercent
            //const reportdetails = modcallpayload.reportdetails //which mod joined
            let reportingusername
            let reportinguserid
            let reportedusername
            let reporteduserid
            let gamename
            let gamekeyname
            let gameid

            for (const [key, value] of Object.entries(reportinguser)) {
              reportingusername = value
              reportinguserid = key
            }

            for (const [key, value] of Object.entries(reporteduser)) {
              reportedusername = value
              reporteduserid = key
            }

            for (const [key, value] of Object.entries(game)) {
              gamename = value
              gamekeyname = key
            }

            switch (gamekeyname) {
              case "ACSGroundsV1":
                gameid = "5223287266"
                break;

              case "ACSTestingPlace":
                gameid = "6262966584"
                break;

              case "ACSJungle":
                gameid = "7120086775"
                break;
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
                { name: ":warning: EASI / ~~TASE~~ Flagged", value: isFlagged },
                { name: ":pager: Report Reason", value: reportreason },
                { name: ":triangular_flag_on_post: Suspicion Meter", value: "**" + suspicionpercent + "%**", inline: true },
                //{name: ":globe_with_meridians: Translation", value: translatedText},
                { name: ":link: Join Link 1", value: "[Launch & autojoin (1)](https://www.roblox.com/games/start?placeId=" + gameid + '&launchData={"ReportJobId":"' + jobid + '"})', inline: true },
                { name: ":link: Join Link 2", value: "[Launch & autojoin (2)](https://www.roblox.com/games/5223287266/ACS-Phoenix-Grounds?serverJobId=" + jobid + ")", inline: true },
                { name: ":postbox: Server's JobId", value: "`" + jobid + "`" }
              ]
            }

            let dataToSend = [
              {
                MessageTo: "discordbot.js",
                Type: "Embed",
                Payload: {
                  ServerToSendTo: "719673864111652936",
                  ChannelToSendTo: "908390430863929404",
                  Embed: newEmbed,
                  Text: "<@&941348501151961108> " + reportedusername + " (" + reporteduserid + ")",
                },
              }
            ]

            shared.shareData(dataToSend)
            break;
          }

          case "logging": {
            //const timestart = Date.now()
            const modcallpayload = payload2.payload
            const game = modcallpayload.game //used to indicate the game
            const commands = modcallpayload.commands
            const jobid = modcallpayload.jobid
            //let reportdetails = modcallpayload.reportdetails //which mod joined

            let text = ""
            let gamename
            //let gameid

            for (const value of Object.values(game)) {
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
                  ServerToSendTo: "719673864111652936",
                  ChannelToSendTo: "1291314421511094272",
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
                  ServerToSendTo: "719673864111652936",
                  ChannelToSendTo: "1291040473242271886",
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

              newEmbed.color = extras.customColor ?? 0x600080
              dataToSend[0].Payload.ServerToSendTo = "719673864111652936"
              dataToSend[0].Payload.ChannelToSendTo = "1400985463162142832"
              setTimeout(() => shared.shareData(dataToSend), 1000)
            } else {
              shared.shareData(dataToSend)
            }
            break;
          }

          case "suspicion": {
            const modcallpayload = payload2.payload
            const reporteduser = modcallpayload.reporteduser //the user that as reported
            const suspicionpercent = modcallpayload.suspicionpercent
            const suspiciondetails = modcallpayload.suspiciondetails
            const game = modcallpayload.game //used to indicate the game
            const jobid = modcallpayload.jobid
            //let reportdetails = modcallpayload.reportdetails //which mod joined

            let reportedusername
            let reporteduserid
            let gamename
            let gamekeyname
            let gameid


            for (const [key, value] of Object.entries(reporteduser)) {
              reportedusername = value
              reporteduserid = key
            }

            for (const [key, value] of Object.entries(game)) {
              gamename = value
              gamekeyname = key
            }

            switch (gamekeyname) {
              case "ACSGroundsV1":
                gameid = "5223287266"
                break;

              case "ACSTestingPlace":
                gameid = "6262966584"
                break;

              case "ACSJungle":
                gameid = "7120086775"
                break;
            }

            shared.addToCacheUsernameByUserID(reporteduserid, reportedusername);
            shared.addToCacheUserIDByUsername(reportedusername, reporteduserid);

            const newEmbed = {
              ["title"]: ":loudspeaker: Suspicion Report",
              ["footer"]: defaultFooter,
              ["image"]: await shared.getRobloxAvatarPic(reporteduserid, imageSize, "avatar"),
              ["color"]: 0xFE9900,
              ["description"]: "From: " + gamename,
              ["fields"]: [
                { name: ":name_badge: Suspicious User", value: "**[" + reportedusername + "](https://www.roblox.com/users/" + reporteduserid + "/profile)** (" + reporteduserid + ")", inline: true },
                //{name: ":pencil: `group`", value: groupid, inline: true},
                { name: ":pager: Suspicion Details", value: suspiciondetails, inline: false },
                //{name: ":globe_with_meridians: Translation", value: translatedText},
                { name: ":triangular_flag_on_post: Suspicion Meter", value: "**" + suspicionpercent + "%**", inline: true },
                { name: ":link: Join Link 1", value: "[Launch & autojoin (1)](https://www.roblox.com/games/start?placeId=" + gameid + '&launchData={"ReportJobId":"' + jobid + '"})', inline: true },
                { name: ":link: Join Link 2", value: "[Launch & autojoin (2)](https://www.roblox.com/games/5223287266/ACS-Phoenix-Grounds?serverJobId=" + jobid + ")", inline: true },
                { name: ":postbox: Server's JobId", value: "`" + jobid + "`" }
              ]
            }

            const dataToSend = [
              {
                MessageTo: "discordbot.js",
                Type: "Embed",
                Payload: {
                  ServerToSendTo: "719673864111652936",
                  ChannelToSendTo: "908390430863929404",
                  Embed: newEmbed,
                  Text: "<@&941348501151961108>" + reportedusername + " (" + reporteduserid + ")",
                },
              }
            ]

            shared.shareData(dataToSend)
            break;
          }
        }
        break;
      }
    }
  }
  response.status(200).send(responseBody)
  responseBody = []
}

module.exports = {
  init: init,
  webhook: webhook
}