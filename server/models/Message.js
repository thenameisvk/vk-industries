'use strict';
const mongoose = require('mongoose');

/* Chat messages auto-delete after 24 hours (MongoDB TTL index), which is
   exactly what the chat window promises — and keeps the collection tiny. */
const messageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    from: { type: String, enum: ['u', 'a'], required: true },        // u = customer, a = admin
    text: { type: String, required: true, trim: true, maxlength: 500 },
    /* chat = normal conversation (also what every older message is).
       The other kinds are notifications sent by the admin side; they share this
       collection so they also vanish after 24 hours and need no extra storage. */
    kind: { type: String, enum: ['chat', 'greeting', 'warning', 'alert', 'payment', 'offer'], default: 'chat' },
    auto: { type: Boolean, default: false },                        // written by PayBack itself, not typed by a person
    read: { type: Boolean, default: false },                         // read by the OTHER side
    at: { type: Date, default: Date.now, index: { expireAfterSeconds: 86400 } },
  },
  { collection: 'messages', versionKey: false }
);
messageSchema.index({ user: 1, at: 1 });

/* every notice or reply from PayBack also goes to the customer's phone */
const toPhone = (m) => {
  if (m.from === 'a') require('../utils/push').notify(m.user, m.text).catch(() => {});
};
messageSchema.post('save', toPhone);
messageSchema.post('insertMany', (docs) => docs.forEach(toPhone));

module.exports = mongoose.model('Message', messageSchema);
module.exports.NOTICE_KINDS = ['greeting', 'warning', 'alert', 'payment', 'offer'];
module.exports.CHAT = { $in: ['chat', null] };   // matches old messages that have no kind
