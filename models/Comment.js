const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Comment Schema definition
const commentSchema = new Schema({
    text: { 
        type: String, 
        required: true,
        trim: true
    },
    author: { 
        type: Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    post: { 
        type: Schema.Types.ObjectId, 
        ref: 'Post', 
        required: true 
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

const MongooseComment = mongoose.model('Comment', commentSchema);
const { createMockModel } = require('./mockModel');
const MockComment = createMockModel('Comment');

const CommentProxy = new Proxy(function() {}, {
    construct(target, args, newTarget) {
        const ModelClass = global.isFallbackMode ? MockComment : MongooseComment;
        return Reflect.construct(ModelClass, args, newTarget);
    },
    get(target, prop, receiver) {
        const ModelClass = global.isFallbackMode ? MockComment : MongooseComment;
        const val = Reflect.get(ModelClass, prop, receiver);
        if (typeof val === 'function') {
            return val.bind(ModelClass);
        }
        return val;
    }
});

module.exports = CommentProxy;

