require "test_helper"

class MeetingTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(email: "meeting-#{SecureRandom.hex(4)}@example.com", name: "Owner", password: "secret123")
  end

  test "applies defaults for notes and metadata" do
    meeting = @user.meetings.create!

    assert_equal "Untitled meeting", meeting.title
    assert_equal "", meeting.participants
    assert_equal "audio", meeting.mode
    assert_equal 0, meeting.duration_sec
    assert_equal "00:00", meeting.duration_label
    assert_equal "", meeting.transcript
    assert_equal [], meeting.notes["requirements"]
    assert_equal [], meeting.notes["action_items"]
  end

  test "validates mode is audio or video" do
    meeting = @user.meetings.build(mode: "invalid")

    assert_not meeting.valid?
    assert_includes meeting.errors[:mode], "is not included in the list"
  end

  test "validates duration_sec is non-negative" do
    meeting = @user.meetings.build(duration_sec: -1)

    assert_not meeting.valid?
    assert_includes meeting.errors[:duration_sec], "must be greater than or equal to 0"
  end

  test "stores structured notes" do
    meeting = @user.meetings.create!(
      notes: { "requirements" => ["Req 1"], "action_items" => ["Action 1"] }
    )

    meeting.reload
    assert_equal ["Req 1"], meeting.notes["requirements"]
    assert_equal ["Action 1"], meeting.notes["action_items"]
  end
end
