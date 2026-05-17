const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../db.json');

// Ensure db.json exists and read it
function readDb() {
    try {
        if (!fs.existsSync(dbPath)) {
            const initial = { users: [], posts: [], comments: [] };
            fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
            return initial;
        }
        const data = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(data || '{"users":[],"posts":[],"comments":[]}');
    } catch (err) {
        console.error('Error reading JSON fallback DB:', err);
        return { users: [], posts: [], comments: [] };
    }
}

function writeDb(data) {
    try {
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('Error writing JSON fallback DB:', err);
    }
}

// Chained Query Promise implementation for .populate().sort()
class QueryPromise {
    constructor(data) {
        this.data = data;
    }
    populate(pathConfig, select) {
        const db = readDb();
        if (Array.isArray(this.data)) {
            this.data.forEach(item => populateItem(item, db, pathConfig));
        } else if (this.data) {
            populateItem(this.data, db, pathConfig);
        }
        return this;
    }
    sort(options) {
        if (options && options.createdAt === -1) {
            if (Array.isArray(this.data)) {
                this.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }
        }
        return this;
    }
    then(resolve, reject) {
        resolve(this.data);
    }
}

// Populate item properties dynamically based on schemas
function populateItem(item, db, pathConfig) {
    if (typeof pathConfig === 'string') {
        if (pathConfig === 'author' && item.author) {
            const authorId = item.author.toString();
            const user = db.users.find(u => u._id === authorId);
            if (user) {
                item.author = { _id: user._id, username: user.username };
            }
        } else if (pathConfig === 'followers' && Array.isArray(item.followers)) {
            item.followers = item.followers.map(id => {
                const user = db.users.find(u => u._id === id.toString());
                return user ? { _id: user._id, username: user.username } : id;
            });
        } else if (pathConfig === 'following' && Array.isArray(item.following)) {
            item.following = item.following.map(id => {
                const user = db.users.find(u => u._id === id.toString());
                return user ? { _id: user._id, username: user.username } : id;
            });
        }
    } else if (pathConfig && typeof pathConfig === 'object') {
        const p = pathConfig.path;
        if (p === 'comments' && Array.isArray(item.comments)) {
            item.comments = item.comments.map(commentId => {
                const comment = db.comments.find(c => c._id === commentId.toString());
                if (comment) {
                    const clonedComment = { ...comment };
                    if (pathConfig.populate) {
                        populateItem(clonedComment, db, pathConfig.populate);
                    }
                    return clonedComment;
                }
                return commentId;
            });
        }
    }
}

function augmentArrays(obj) {
    for (const key of Object.keys(obj)) {
        if (Array.isArray(obj[key])) {
            const arr = obj[key];
            if (!arr.pull) {
                arr.pull = function(element) {
                    const strEl = element ? element.toString() : '';
                    const index = this.findIndex(x => x && x.toString() === strEl);
                    if (index > -1) {
                        this.splice(index, 1);
                    }
                    return this;
                };
            }
        }
    }
}

function createMockModel(collectionName) {
    const pluralName = collectionName.toLowerCase() + 's';

    class MockInstance {
        constructor(data) {
            Object.assign(this, data);
            if (!this._id) {
                this._id = Math.random().toString(36).substr(2, 9);
            }
            if (!this.createdAt) {
                this.createdAt = new Date().toISOString();
            }
            if (pluralName === 'users') {
                if (!this.bio) this.bio = 'Hello! I am new here.';
                if (!this.profilePicture) this.profilePicture = 'https://ui-avatars.com/api/?background=random';
                if (!this.followers) this.followers = [];
                if (!this.following) this.following = [];
            } else if (pluralName === 'posts') {
                if (!this.likes) this.likes = [];
                if (!this.comments) this.comments = [];
            }
            augmentArrays(this);
        }

        async save() {
            const db = readDb();
            const index = db[pluralName].findIndex(x => x._id === this._id);
            // Prepare clean object for DB storage (without functions)
            const plainObj = {};
            for (const key of Object.keys(this)) {
                if (typeof this[key] !== 'function') {
                    plainObj[key] = this[key];
                }
            }
            if (index === -1) {
                db[pluralName].push(plainObj);
            } else {
                db[pluralName][index] = plainObj;
            }
            writeDb(db);
            return this;
        }

        async deleteOne() {
            const db = readDb();
            db[pluralName] = db[pluralName].filter(x => x._id !== this._id);
            writeDb(db);
            return { deletedCount: 1 };
        }
    }

    // Static Methods
    MockInstance.find = function(query = {}) {
        const db = readDb();
        let items = db[pluralName];
        
        // Handle filter queries
        if (query.author) {
            items = items.filter(x => x.author && x.author.toString() === query.author.toString());
        }
        
        // Return instances
        const instances = items.map(x => new MockInstance(x));
        return new QueryPromise(instances);
    };

    MockInstance.findOne = function(query = {}) {
        const db = readDb();
        let item = null;

        if (query.$or) {
            // Find by email or username
            item = db[pluralName].find(x => {
                return query.$or.some(q => {
                    if (q.email && x.email === q.email.toLowerCase()) return true;
                    if (q.username && x.username === q.username) return true;
                    return false;
                });
            });
        } else if (query.email) {
            item = db[pluralName].find(x => x.email === query.email.toLowerCase());
        } else if (query.username) {
            item = db[pluralName].find(x => x.username === query.username);
        } else if (query._id) {
            item = db[pluralName].find(x => x._id === query._id.toString());
        }

        return new QueryPromise(item ? new MockInstance(item) : null);
    };

    MockInstance.findById = function(id) {
        if (!id) return new QueryPromise(null);
        const db = readDb();
        const item = db[pluralName].find(x => x._id === id.toString());
        return new QueryPromise(item ? new MockInstance(item) : null);
    };

    MockInstance.findByIdAndUpdate = async function(id, update) {
        const db = readDb();
        const item = db[pluralName].find(x => x._id === id.toString());
        if (!item) return null;

        if (update.$push && update.$push.comments) {
            if (!item.comments) item.comments = [];
            item.comments.push(update.$push.comments.toString());
        }

        writeDb(db);
        return new MockInstance(item);
    };

    MockInstance.findOneAndUpdate = async function(query, update) {
        const db = readDb();
        const item = db[pluralName].find(x => {
            if (query.username && x.username === query.username) return true;
            return false;
        });
        if (!item) return null;

        Object.assign(item, update);
        writeDb(db);
        return new MockInstance(item);
    };

    MockInstance.deleteMany = async function(query = {}) {
        const db = readDb();
        if (query.post) {
            db[pluralName] = db[pluralName].filter(x => x.post && x.post.toString() !== query.post.toString());
        }
        writeDb(db);
        return { deletedCount: 1 };
    };

    return MockInstance;
}

module.exports = {
    createMockModel,
    isFallbackMode: () => global.isFallbackMode || false
};
