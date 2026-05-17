const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// User Schema definition
const userSchema = new Schema({
    username: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true
    },
    email: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true,
        lowercase: true
    },
    password: { 
        type: String, 
        required: true 
    },
    bio: {
        type: String,
        default: 'Hello! I am new here.'
    },
    profilePicture: {
        type: String,
        default: 'https://ui-avatars.com/api/?background=random'
    },
    followers: [{
        type: Schema.Types.ObjectId,
        ref: 'User'
    }],
    following: [{
        type: Schema.Types.ObjectId,
        ref: 'User'
    }],
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

const MongooseUser = mongoose.model('User', userSchema);
const { createMockModel } = require('./mockModel');
const MockUser = createMockModel('User');

const UserProxy = new Proxy(function() {}, {
    construct(target, args, newTarget) {
        const ModelClass = global.isFallbackMode ? MockUser : MongooseUser;
        return Reflect.construct(ModelClass, args, newTarget);
    },
    get(target, prop, receiver) {
        const ModelClass = global.isFallbackMode ? MockUser : MongooseUser;
        const val = Reflect.get(ModelClass, prop, receiver);
        if (typeof val === 'function') {
            return val.bind(ModelClass);
        }
        return val;
    }
});

module.exports = UserProxy;

