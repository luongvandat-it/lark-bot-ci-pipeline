require('dotenv').config();
const express = require('express');
const axios = require('axios');
const fs = require('fs');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const statusIcons = {
    queued: "👏",
    in_progress: "🚀",
    success: "🎉",
    failure: "🤡",
};

const formatMessage = (body) => {
    const { action, repository, sender, workflow_run } = body;
    const status = workflow_run.conclusion || workflow_run.status;
    const branch = workflow_run.head_branch || "unknown branch";
    const commitMessage = workflow_run.head_commit?.message || "No commit message provided";
    const pusher = workflow_run.head_commit?.author?.name || sender?.login || "unknown";
    const commitId = workflow_run.head_commit?.id || "unknown commit ID";

    const utcTimestamp = new Date(workflow_run.created_at);
    utcTimestamp.setHours(utcTimestamp.getHours() + 7);

    const timestamp = utcTimestamp.toLocaleString('en-US', {
        hour12: true,
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric'
    });

    return {
        msg_type: "text",
        content: {
            text: `${statusIcons[status] || "ℹ️"} GitHub Actions Update ${statusIcons[status] || "ℹ️"}
- Repository: ${repository.full_name}
- Workflow: ${workflow_run.name}
- Branch: ${branch}
- Pusher: ${pusher}
- Commit ID: ${commitId}
- Status: ${status}
- Commit Message: ${commitMessage}
- Time: ${timestamp}`
        }
    };
};

app.post('/webhook/template', (req, res) => {
    fs.appendFile('webhook.log', JSON.stringify(req.body, null, 2) + '\n', () => {});

    const url = process.env.LARK_BOT_TEMPLATE;

    if (!url) {
        fs.appendFile('webhook.log', JSON.stringify('LARK_BOT_TEMPLATE environment variable is not set. \n'), () => {})
        return res.status(500).json({ message: 'Fail' });
    }

    try {
        const payload = formatMessage(req.body);

        axios.post(url, payload)
            .then((response) => {
                return res.status(200).json({ message: 'Success' });
            })
            .catch((error) => {
                fs.appendFile('webhook.log', JSON.stringify(error, null, 2) + '\n', () => {});
                return res.status(500).json({ message: 'Fail' });
            });
    } catch (error) {
        fs.appendFile('webhook.log', JSON.stringify(error, null, 2) + '\n', () => {});
        return res.status(500).json({ message: 'Error formatting message' });
    }
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});
