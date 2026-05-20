import { PrismaClient } from '@prisma/client';
import { scrypt } from 'crypto';
import { promisify } from 'util';

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

type SeedUser = {
  id: string;
  googleSub: string;
  email: string;
  password: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  bio?: string;
  followerCount?: string;
  profileLink?: string;
  isPrivate?: boolean;
  isVerified?: boolean;
  hasStory?: boolean;
  isStorySeen?: boolean;
};

type SeedPost = {
  id: string;
  authorId: string;
  hoursAgo: number;
  content: string;
  mediaUrls?: string[];
  likeCount: number;
  replyCount: number;
  repostCount: number;
  replies?: SeedReply[];
};

type SeedReply = {
  id: string;
  authorId: string;
  minutesAgo: number;
  content: string;
};

type SeedActivity = {
  userId: string;
  actorId: string;
  type: 'like' | 'reply' | 'follow' | 'follow_request';
  targetPostId?: string;
  followRequestId?: string;
  minutesAgo: number;
  isRead?: boolean;
};

type SeedFollow = {
  followerId: string;
  followingId: string;
  minutesAgo: number;
};

type SeedFollowRequest = {
  id: string;
  requesterId: string;
  targetId: string;
  status: 'pending' | 'accepted' | 'hidden' | 'rejected';
  minutesAgo: number;
};

const users: SeedUser[] = [
  {
    id: 'john',
    googleSub: 'seed-john',
    email: 'john@thread.local',
    password: 'password123',
    displayName: 'John Michael',
    username: 'john',
    avatarUrl: 'https://i.pravatar.cc/150?img=11',
    bio: 'Passionate about art, photography, and all things creative',
    followerCount: '12',
    profileLink: 'linktr.ee/michael_john7',
    isVerified: true,
  },
  {
    id: 'sarah',
    googleSub: 'seed-sarah',
    email: 'sarah@thread.local',
    password: 'password123',
    displayName: 'Sarah Chen',
    username: 'sarah',
    avatarUrl: 'https://i.pravatar.cc/150?img=1',
    isVerified: true,
    hasStory: true,
  },
  {
    id: 'mike',
    googleSub: 'seed-mike',
    email: 'mike@thread.local',
    password: 'password123',
    displayName: 'Mike Johnson',
    username: 'mike',
    avatarUrl: 'https://i.pravatar.cc/150?img=2',
    isPrivate: true,
    hasStory: true,
    isStorySeen: true,
  },
  {
    id: 'emma',
    googleSub: 'seed-emma',
    email: 'emma@thread.local',
    password: 'password123',
    displayName: 'Emma Wilson',
    username: 'emma',
    avatarUrl: 'https://i.pravatar.cc/150?img=3',
    isVerified: true,
    hasStory: true,
  },
  {
    id: 'techdaily',
    googleSub: 'seed-techdaily',
    email: 'techdaily@thread.local',
    password: 'password123',
    displayName: 'Tech Daily',
    username: 'techdaily',
    avatarUrl: 'https://i.pravatar.cc/150?img=12',
    isVerified: true,
  },
  {
    id: 'david',
    googleSub: 'seed-david',
    email: 'david@thread.local',
    password: 'password123',
    displayName: 'David Kim',
    username: 'david',
    avatarUrl: 'https://i.pravatar.cc/150?img=6',
    hasStory: true,
    isStorySeen: true,
  },
  {
    id: 'alex',
    googleSub: 'seed-alex',
    email: 'alex@thread.local',
    password: 'password123',
    displayName: 'Alex Rivera',
    username: 'alex',
    avatarUrl: 'https://i.pravatar.cc/150?img=8',
    hasStory: true,
    isStorySeen: true,
  },
  {
    id: 'jordan',
    googleSub: 'seed-jordan',
    email: 'jordan@thread.local',
    password: 'password123',
    displayName: 'Jordan Lee',
    username: 'jordan',
    avatarUrl: 'https://i.pravatar.cc/150?img=9',
    hasStory: true,
  },
  {
    id: 'lisa',
    googleSub: 'seed-lisa',
    email: 'lisa@thread.local',
    password: 'password123',
    displayName: 'Lisa Anderson',
    username: 'lisa',
    avatarUrl: 'https://i.pravatar.cc/150?img=5',
    hasStory: true,
  },
  {
    id: 'designweekly',
    googleSub: 'seed-designweekly',
    email: 'designweekly@thread.local',
    password: 'password123',
    displayName: 'Design Weekly',
    username: 'design',
    avatarUrl: 'https://i.pravatar.cc/150?img=15',
    isVerified: true,
  },
  {
    id: 'startupdigest',
    googleSub: 'seed-startupdigest',
    email: 'startupdigest@thread.local',
    password: 'password123',
    displayName: 'Startup Digest',
    username: 'startup',
    avatarUrl: 'https://i.pravatar.cc/150?img=20',
    isVerified: true,
  },
  {
    id: 'emily',
    googleSub: 'seed-emily',
    email: 'emily@thread.local',
    password: 'password123',
    displayName: 'Emily Zhang',
    username: 'emily',
    avatarUrl: 'https://i.pravatar.cc/150?img=10',
    isPrivate: true,
    hasStory: true,
    isStorySeen: true,
  },
];

const posts: SeedPost[] = [
  {
    id: '1',
    authorId: 'sarah',
    hoursAgo: 2,
    content:
      'Just shipped a new feature that reduces load time by 40%! The team has been working on this for months and it finally clicked. Sometimes the best solution is the simplest one.',
    likeCount: 2847,
    replyCount: 2,
    repostCount: 156,
    replies: [
      {
        id: '1-1',
        authorId: 'mike',
        minutesAgo: 60,
        content: "That's incredible! What stack are you using?",
      },
      {
        id: '1-2',
        authorId: 'emma',
        minutesAgo: 45,
        content: 'Congrats! Would love to hear more about the implementation details.',
      },
    ],
  },
  {
    id: '2',
    authorId: 'techdaily',
    hoursAgo: 4,
    content:
      "Breaking: Major tech companies are investing billions in renewable energy. The shift to sustainable computing is no longer optional, it's the future of the industry.",
    mediaUrls: ['https://picsum.photos/800/600?random=1'],
    likeCount: 12500,
    replyCount: 2,
    repostCount: 890,
    replies: [
      {
        id: '2-0',
        authorId: 'john',
        minutesAgo: 180,
        content:
          'This is the kind of infrastructure shift that should be visible in every product roadmap.',
      },
      {
        id: '2-1',
        authorId: 'david',
        minutesAgo: 180,
        content: 'This is great news for the planet!',
      },
    ],
  },
  {
    id: '3',
    authorId: 'alex',
    hoursAgo: 5,
    content:
      'Hot take: Most code reviews are just people showing off their knowledge rather than actually helping. Change my mind.',
    likeCount: 4521,
    replyCount: 3,
    repostCount: 234,
    replies: [
      {
        id: '3-0',
        authorId: 'john',
        minutesAgo: 240,
        content:
          'The best reviews I have seen start with what changed for users, then drill into the code.',
      },
      {
        id: '3-1',
        authorId: 'jordan',
        minutesAgo: 240,
        content:
          'Depends on the team culture honestly. Good code review should be about the code, not the reviewer.',
      },
      {
        id: '3-2',
        authorId: 'lisa',
        minutesAgo: 180,
        content: "I've seen both sides. Some reviews are super helpful, others are just ego trips.",
      },
    ],
  },
  {
    id: '4',
    authorId: 'designweekly',
    hoursAgo: 7,
    content:
      "The best UI is the one that gets out of your way. Simplicity isn't about removing features, it's about making complexity invisible.",
    mediaUrls: ['https://picsum.photos/800/800?random=2'],
    likeCount: 8932,
    replyCount: 445,
    repostCount: 1203,
  },
  {
    id: '5',
    authorId: 'jordan',
    hoursAgo: 8,
    content:
      'Been learning Rust for the past month and I finally understand why people are so passionate about it. The compiler is strict but it teaches you to think differently about memory management.',
    likeCount: 1567,
    replyCount: 234,
    repostCount: 89,
  },
  {
    id: '6',
    authorId: 'startupdigest',
    hoursAgo: 10,
    content:
      "A reminder that not every startup needs to be a unicorn. Building something sustainable that you're proud of is success enough.",
    likeCount: 6200,
    replyCount: 890,
    repostCount: 456,
  },
  {
    id: '7',
    authorId: 'emily',
    hoursAgo: 12,
    content: "Code I wrote 6 months ago is like reading someone else's code. We've all been there.",
    likeCount: 34500,
    replyCount: 1234,
    repostCount: 8900,
  },
  ...Array.from({ length: 23 }, (_, index): SeedPost => {
    const postNumber = index + 8;
    const authors = [
      'john',
      'sarah',
      'mike',
      'emma',
      'techdaily',
      'david',
      'alex',
      'jordan',
      'lisa',
      'designweekly',
      'startupdigest',
      'emily',
    ];
    const contents = [
      'Testing infinite scroll feels different when the feed has enough real-looking content. This one is here to make lazy loading easier to spot.',
      'Small product detail I appreciate: when loading more data does not jump the scroll position. It sounds basic until it breaks.',
      'Spent the morning cleaning up a component tree. The feature did not change, but debugging it became ten times easier.',
      'A good placeholder state should feel quiet. Users should know something is loading without the interface screaming for attention.',
      'Pagination bugs usually hide near the boundary between the last item of one page and the first item of the next page.',
      'Designing mobile feeds is mostly about rhythm: avatar, text, image, actions, then enough spacing to breathe.',
      'When performance work is done well, nobody notices. They just stop feeling friction.',
      'The best test data has variety: short posts, long posts, posts with images, and posts that make the layout wrap naturally.',
      'Today I learned that predictable IDs make local seed data much easier to reset and reason about.',
      'Backend pagination should be boring. Stable ordering, clear cursor, one extra record to detect the next page.',
      'A feed with only five records can make every frontend implementation look correct. Add more data and the truth shows up.',
      'Images in a scroll list are where layout assumptions go to be tested. Aspect ratios matter more than expected.',
      'I like when APIs return both the data and simple metadata. The frontend can stay focused on rendering and interaction.',
      'Refactoring is easier when the sample data covers enough edge cases to make regressions visible immediately.',
      'Cursor-based loading feels cleaner than page numbers for feeds, especially when new posts can appear at the top.',
      'A tiny delay in loading more items can be useful during development because it reveals whether the loading state is polished.',
      'Mock content should not be too perfect. Real feeds have mixed lengths, mixed media, and uneven engagement.',
      'The fastest way to debug lazy loading is to make the dataset large enough that scrolling becomes a real workflow.',
      'If the tenth item has an image and the eleventh does not, you quickly find out whether the list item height logic is solid.',
      'Reliable seed scripts are underrated. They turn frontend testing from guesswork into a repeatable loop.',
      'One thing I always check in a feed: can I refresh, scroll, load more, and open detail without duplicate items?',
      'A little content diversity goes a long way when testing typography, spacing, and truncation on smaller screens.',
      'This is the thirtieth seeded post. If you can reach this one smoothly, lazy loading is probably wired up correctly.',
    ];
    const hasMedia = postNumber % 4 === 0 || postNumber % 7 === 0;

    return {
      id: String(postNumber),
      authorId: authors[index % authors.length],
      hoursAgo: postNumber + 6,
      content: contents[index],
      mediaUrls: hasMedia
        ? [`https://picsum.photos/800/${postNumber % 3 === 0 ? 1000 : 600}?random=${postNumber}`]
        : undefined,
      likeCount: 120 + postNumber * 137,
      replyCount: postNumber % 5 === 0 ? 0 : 8 + postNumber * 3,
      repostCount: postNumber % 3 === 0 ? 12 + postNumber * 2 : postNumber,
    };
  }),
];

const activities: SeedActivity[] = [
  {
    userId: 'john',
    actorId: 'emily',
    type: 'follow_request',
    followRequestId: 'freq_seed_emily_john',
    minutesAgo: 3,
  },
  {
    userId: 'john',
    actorId: 'lisa',
    type: 'follow',
    minutesAgo: 5,
  },
  {
    userId: 'john',
    actorId: 'techdaily',
    type: 'follow',
    minutesAgo: 6,
  },
  {
    userId: 'john',
    actorId: 'mike',
    type: 'follow',
    minutesAgo: 7,
  },
  {
    userId: 'john',
    actorId: 'sarah',
    type: 'reply',
    targetPostId: '1',
    minutesAgo: 8,
  },
  {
    userId: 'john',
    actorId: 'emma',
    type: 'like',
    targetPostId: '3',
    minutesAgo: 16,
  },
  {
    userId: 'john',
    actorId: 'techdaily',
    type: 'follow',
    minutesAgo: 28,
  },
  {
    userId: 'john',
    actorId: 'alex',
    type: 'reply',
    targetPostId: '2',
    minutesAgo: 42,
  },
  {
    userId: 'john',
    actorId: 'designweekly',
    type: 'like',
    targetPostId: '8',
    minutesAgo: 65,
  },
  {
    userId: 'john',
    actorId: 'mike',
    type: 'follow',
    minutesAgo: 90,
    isRead: true,
  },
  {
    userId: 'john',
    actorId: 'jordan',
    type: 'like',
    targetPostId: '15',
    minutesAgo: 120,
    isRead: true,
  },
  {
    userId: 'john',
    actorId: 'lisa',
    type: 'reply',
    targetPostId: '20',
    minutesAgo: 180,
    isRead: true,
  },
  {
    userId: 'sarah',
    actorId: 'john',
    type: 'like',
    targetPostId: '1',
    minutesAgo: 22,
  },
  {
    userId: 'sarah',
    actorId: 'emily',
    type: 'follow',
    minutesAgo: 75,
  },
  {
    userId: 'techdaily',
    actorId: 'john',
    type: 'reply',
    targetPostId: '2',
    minutesAgo: 110,
  },
  {
    userId: 'alex',
    actorId: 'john',
    type: 'like',
    targetPostId: '3',
    minutesAgo: 145,
    isRead: true,
  },
];

const follows: SeedFollow[] = [
  {
    followerId: 'lisa',
    followingId: 'john',
    minutesAgo: 5,
  },
  {
    followerId: 'techdaily',
    followingId: 'john',
    minutesAgo: 6,
  },
  {
    followerId: 'john',
    followingId: 'techdaily',
    minutesAgo: 4,
  },
  {
    followerId: 'mike',
    followingId: 'john',
    minutesAgo: 7,
  },
  {
    followerId: 'sarah',
    followingId: 'john',
    minutesAgo: 35,
  },
  {
    followerId: 'john',
    followingId: 'emma',
    minutesAgo: 55,
  },
];

const followRequests: SeedFollowRequest[] = [
  {
    id: 'freq_seed_emily_john',
    requesterId: 'emily',
    targetId: 'john',
    status: 'pending',
    minutesAgo: 3,
  },
  {
    id: 'freq_seed_john_mike',
    requesterId: 'john',
    targetId: 'mike',
    status: 'pending',
    minutesAgo: 4,
  },
];

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

async function hashPassword(password: string): Promise<string> {
  const salt = 'seed-password-salt';
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function main() {
  const userIds = users.map((user) => user.id);
  const postIds = posts.map((post) => post.id);

  await prisma.activity.deleteMany({
    where: {
      OR: [
        { userId: { in: userIds } },
        { actorId: { in: userIds } },
        { targetPostId: { in: postIds } },
      ],
    },
  });
  await prisma.followRequest.deleteMany({
    where: {
      OR: [{ requesterId: { in: userIds } }, { targetId: { in: userIds } }],
    },
  });
  await prisma.follow.deleteMany({
    where: {
      OR: [{ followerId: { in: userIds } }, { followingId: { in: userIds } }],
    },
  });
  await prisma.like.deleteMany({
    where: { OR: [{ userId: { in: userIds } }, { postId: { in: postIds } }] },
  });
  await prisma.reply.deleteMany({
    where: { OR: [{ authorId: { in: userIds } }, { postId: { in: postIds } }] },
  });
  await prisma.post.deleteMany({
    where: { OR: [{ id: { in: postIds } }, { authorId: { in: userIds } }] },
  });

  for (const user of users) {
    const passwordHash = await hashPassword(user.password);
    await prisma.user.upsert({
      where: { googleSub: user.googleSub },
      update: {
        email: user.email,
        passwordHash,
        displayName: user.displayName,
        username: user.username,
        avatarUrl: user.avatarUrl,
        bio: user.bio || '',
        followerCount: user.followerCount || '0',
        profileLink: user.profileLink,
        isPrivate: user.isPrivate || false,
        isVerified: user.isVerified || false,
        hasStory: user.hasStory || false,
        isStorySeen: user.isStorySeen || false,
      } as any,
      create: {
        id: user.id,
        googleSub: user.googleSub,
        email: user.email,
        passwordHash,
        displayName: user.displayName,
        username: user.username,
        avatarUrl: user.avatarUrl,
        bio: user.bio || '',
        followerCount: user.followerCount || '0',
        profileLink: user.profileLink,
        isPrivate: user.isPrivate || false,
        isVerified: user.isVerified || false,
        hasStory: user.hasStory || false,
        isStorySeen: user.isStorySeen || false,
      } as any,
    });
  }

  for (const post of posts) {
    await prisma.post.create({
      data: {
        id: post.id,
        authorId: post.authorId,
        content: post.content,
        mediaUrls: post.mediaUrls || [],
        likeCount: post.likeCount,
        replyCount: post.replyCount,
        repostCount: post.repostCount,
        createdAt: hoursAgo(post.hoursAgo),
        replies: {
          create:
            post.replies?.map((reply) => ({
              id: reply.id,
              authorId: reply.authorId,
              content: reply.content,
              createdAt: minutesAgo(reply.minutesAgo),
            })) || [],
        },
      } as any,
    });
  }

  await prisma.follow.createMany({
    data: follows.map((follow) => ({
      followerId: follow.followerId,
      followingId: follow.followingId,
      createdAt: minutesAgo(follow.minutesAgo),
    })),
    skipDuplicates: true,
  });

  await prisma.followRequest.createMany({
    data: followRequests.map((request) => ({
      id: request.id,
      requesterId: request.requesterId,
      targetId: request.targetId,
      status: request.status,
      createdAt: minutesAgo(request.minutesAgo),
      updatedAt: minutesAgo(request.minutesAgo),
    })),
    skipDuplicates: true,
  });

  await prisma.activity.createMany({
    data: activities.map((activity) => ({
      userId: activity.userId,
      actorId: activity.actorId,
      type: activity.type,
      targetPostId: activity.targetPostId,
      followRequestId: activity.followRequestId,
      isRead: activity.isRead || false,
      createdAt: minutesAgo(activity.minutesAgo),
    })),
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
