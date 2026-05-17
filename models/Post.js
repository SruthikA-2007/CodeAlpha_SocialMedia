const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Post Schema definition
const postSchema = new Schema({
    content: { 
        type: String, 
        required: true,
        trim: true
    },
    imageUrl: {
        type: String,
        trim: true
    },
    author: { 
        type: Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    likes: [{
        type: Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: [{ 
        type: Schema.Types.ObjectId, 
        ref: 'Comment' 
    }],
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

const MongoosePost = mongoose.model('Post', postSchema);
const { createMockModel } = require('./mockModel');
const MockPost = createMockModel('Post');

const PostProxy = new Proxy(function() {}, {
    construct(target, args, newTarget) {
        const ModelClass = global.isFallbackMode ? MockPost : MongoosePost;
        return Reflect.construct(ModelClass, args, newTarget);
    },
    get(target, prop, receiver) {
        const ModelClass = global.isFallbackMode ? MockPost : MongoosePost;
        const val = Reflect.get(ModelClass, prop, receiver);
        if (typeof val === 'function') {
            return val.bind(ModelClass);
        }
        return val;
    }
});

module.exports = PostProxy;

